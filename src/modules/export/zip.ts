export interface ZipEntryInput {
  name: string;
  data: Uint8Array;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i += 1) {
    crc = CRC32_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

const utf8Encoder = new TextEncoder();
const utf8Decoder = new TextDecoder('utf-8', { fatal: false });

export function isZipArchiveBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 4) {
    return false;
  }
  return (
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    ((bytes[2] === 0x03 && bytes[3] === 0x04) ||
      (bytes[2] === 0x05 && bytes[3] === 0x06))
  );
}

function sanitizeZipPath(rawName: string): string | null {
  const normalized = rawName.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!normalized || normalized.endsWith('/')) {
    return null;
  }
  const parts = normalized.split('/').filter((p) => p.length > 0 && p !== '.');
  if (parts.length === 0 || parts.some((p) => p === '..')) {
    return null;
  }
  return parts.join('/');
}

/**
 * Builds an uncompressed standard PKZIP archive (STORE method 0, UTF-8 filenames, CRC-32).
 */
export function buildZipArchive(entries: readonly ZipEntryInput[]): Uint8Array {
  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let offset = 0;
  let centralSize = 0;

  for (const entry of entries) {
    const cleanName = sanitizeZipPath(entry.name);
    if (!cleanName) {
      throw new Error(`Invalid archive entry name: ${entry.name}`);
    }
    const nameBytes = utf8Encoder.encode(cleanName);
    const checksum = crc32(entry.data);
    const size = entry.data.length;

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // STORE
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localChunks.push(localHeader, entry.data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true); // STORE
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralChunks.push(centralHeader);
    offset += localHeader.length + size;
    centralSize += centralHeader.length;
  }

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLength = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalLength);
  let cursor = 0;
  for (const chunk of localChunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  for (const chunk of centralChunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  out.set(eocd, cursor);
  return out;
}

// --- Pure-TS RFC 1951 Inflate (handles external DEFLATE-compressed ZIP entries) ---

interface HuffmanTree {
  counts: Int32Array;
  symbols: Int32Array;
}

function buildHuffmanTree(lengths: readonly number[]): HuffmanTree {
  const maxBits = 15;
  const counts = new Int32Array(maxBits + 1);
  for (let i = 0; i < lengths.length; i += 1) {
    const len = lengths[i];
    if (len > 0) {
      counts[len] += 1;
    }
  }

  const offsets = new Int32Array(maxBits + 1);
  let total = 0;
  for (let b = 1; b <= maxBits; b += 1) {
    offsets[b] = total;
    total += counts[b];
  }

  const symbols = new Int32Array(lengths.length);
  for (let sym = 0; sym < lengths.length; sym += 1) {
    const len = lengths[sym];
    if (len > 0) {
      symbols[offsets[len]] = sym;
      offsets[len] += 1;
    }
  }
  return { counts, symbols };
}

const FIXED_LIT_TREE = (() => {
  const lengths = new Array<number>(288);
  for (let i = 0; i <= 143; i += 1) lengths[i] = 8;
  for (let i = 144; i <= 255; i += 1) lengths[i] = 9;
  for (let i = 256; i <= 279; i += 1) lengths[i] = 7;
  for (let i = 280; i <= 287; i += 1) lengths[i] = 8;
  return buildHuffmanTree(lengths);
})();

const FIXED_DIST_TREE = (() => {
  const lengths = new Array<number>(32).fill(5);
  return buildHuffmanTree(lengths);
})();

const LEN_BASE = [
  3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131,
  163, 195, 227, 258,
];
const LEN_EXTRA = [
  0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0,
];
const DIST_BASE = [
  1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049,
  3073, 4097, 6145, 8193, 12289, 16385, 24577,
];
const DIST_EXTRA = [
  0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13,
];
const CL_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

function inflateRaw(input: Uint8Array, expectedSize?: number): Uint8Array {
  let bytePos = 0;
  let bitBuf = 0;
  let bitCount = 0;

  const readBits = (n: number): number => {
    while (bitCount < n) {
      if (bytePos >= input.length) {
        throw new Error('Unexpected end of compressed ZIP stream');
      }
      bitBuf |= input[bytePos++] << bitCount;
      bitCount += 8;
    }
    const val = bitBuf & ((1 << n) - 1);
    bitBuf >>>= n;
    bitCount -= n;
    return val;
  };

  const decodeSymbol = (tree: HuffmanTree): number => {
    let code = 0;
    let first = 0;
    let index = 0;
    for (let len = 1; len <= 15; len += 1) {
      code |= readBits(1);
      const count = tree.counts[len];
      if (code - count < first) {
        return tree.symbols[index + (code - first)];
      }
      index += count;
      first += count;
      first <<= 1;
      code <<= 1;
    }
    throw new Error('Corrupt Huffman code in ZIP stream');
  };

  let out = new Uint8Array(Math.max(expectedSize ?? 256, 256));
  let outLen = 0;

  const ensureCapacity = (extra: number) => {
    if (outLen + extra <= out.length) {
      return;
    }
    let nextCap = out.length * 2;
    while (nextCap < outLen + extra) {
      nextCap *= 2;
    }
    const next = new Uint8Array(nextCap);
    next.set(out.subarray(0, outLen));
    out = next;
  };

  let isFinal = 0;
  do {
    isFinal = readBits(1);
    const btype = readBits(2);

    if (btype === 0) {
      bitBuf = 0;
      bitCount = 0;
      if (bytePos + 4 > input.length) {
        throw new Error('Truncated stored DEFLATE block');
      }
      const len = input[bytePos] | (input[bytePos + 1] << 8);
      const nlen = input[bytePos + 2] | (input[bytePos + 3] << 8);
      bytePos += 4;
      if ((len ^ 0xffff) !== nlen || bytePos + len > input.length) {
        throw new Error('Invalid stored DEFLATE block');
      }
      ensureCapacity(len);
      out.set(input.subarray(bytePos, bytePos + len), outLen);
      bytePos += len;
      outLen += len;
      continue;
    }

    let litTree: HuffmanTree;
    let distTree: HuffmanTree;
    if (btype === 1) {
      litTree = FIXED_LIT_TREE;
      distTree = FIXED_DIST_TREE;
    } else if (btype === 2) {
      const hlit = readBits(5) + 257;
      const hdist = readBits(5) + 1;
      const hclen = readBits(4) + 4;
      const clLengths = new Array<number>(19).fill(0);
      for (let i = 0; i < hclen; i += 1) {
        clLengths[CL_ORDER[i]] = readBits(3);
      }
      const clTree = buildHuffmanTree(clLengths);
      const allLengths: number[] = [];
      while (allLengths.length < hlit + hdist) {
        const sym = decodeSymbol(clTree);
        if (sym < 16) {
          allLengths.push(sym);
        } else {
          const prev = allLengths[allLengths.length - 1] ?? 0;
          const repeat =
            sym === 16 ? 3 + readBits(2) : sym === 17 ? 3 + readBits(3) : 11 + readBits(7);
          const fillVal = sym === 16 ? prev : 0;
          for (let r = 0; r < repeat; r += 1) {
            allLengths.push(fillVal);
          }
        }
      }
      litTree = buildHuffmanTree(allLengths.slice(0, hlit));
      distTree = buildHuffmanTree(allLengths.slice(hlit));
    } else {
      throw new Error('Unsupported DEFLATE block type');
    }

    for (;;) {
      const sym = decodeSymbol(litTree);
      if (sym < 256) {
        ensureCapacity(1);
        out[outLen++] = sym;
      } else if (sym === 256) {
        break;
      } else {
        const lenIdx = sym - 257;
        const length = LEN_BASE[lenIdx] + readBits(LEN_EXTRA[lenIdx]);
        const distSym = decodeSymbol(distTree);
        const distance = DIST_BASE[distSym] + readBits(DIST_EXTRA[distSym]);
        if (distance <= 0 || distance > outLen) {
          throw new Error('Invalid DEFLATE back-reference');
        }
        ensureCapacity(length);
        for (let i = 0; i < length; i += 1) {
          out[outLen] = out[outLen - distance];
          outLen += 1;
        }
      }
    }
  } while (isFinal === 0);

  return out.subarray(0, outLen);
}

/**
 * Parses a standard PKZIP archive (STORE or DEFLATE) and verifies CRC-32 checksums.
 */
export function parseZipArchive(bytes: Uint8Array): Map<string, Uint8Array> {
  if (bytes.length < 22) {
    throw new Error('Selected file is not a valid ZIP archive');
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  let eocdOffset = -1;
  const minOffset = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minOffset; i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Missing ZIP directory header');
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const files = new Map<string, Uint8Array>();

  let cursor = cdOffset;
  for (let idx = 0; idx < totalEntries; idx += 1) {
    if (cursor + 46 > bytes.length || view.getUint32(cursor, true) !== 0x02014b50) {
      throw new Error('Corrupt ZIP central directory');
    }
    const flags = view.getUint16(cursor + 8, true);
    if ((flags & 0x0001) !== 0) {
      throw new Error('Encrypted ZIP archives are not supported');
    }
    const method = view.getUint16(cursor + 10, true);
    const expectedCrc = view.getUint32(cursor + 16, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const uncompressedSize = view.getUint32(cursor + 24, true);
    const nameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const localHeaderOffset = view.getUint32(cursor + 42, true);

    const rawName = utf8Decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLen));
    cursor += 46 + nameLen + extraLen + commentLen;

    const cleanName = sanitizeZipPath(rawName);
    if (!cleanName) {
      continue;
    }

    if (
      localHeaderOffset + 30 > bytes.length ||
      view.getUint32(localHeaderOffset, true) !== 0x04034b50
    ) {
      throw new Error(`Corrupt ZIP entry header for ${cleanName}`);
    }
    const localNameLen = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > bytes.length) {
      throw new Error(`Truncated ZIP entry data for ${cleanName}`);
    }

    const rawPayload = bytes.subarray(dataStart, dataEnd);
    let data: Uint8Array;
    if (method === 0) {
      data = new Uint8Array(rawPayload);
    } else if (method === 8) {
      data = inflateRaw(rawPayload, uncompressedSize);
    } else {
      throw new Error(`Unsupported ZIP compression method (${method}) for ${cleanName}`);
    }

    if (crc32(data) !== expectedCrc) {
      throw new Error(`Checksum mismatch in ZIP entry: ${cleanName}`);
    }

    files.set(cleanName, data);
  }

  return files;
}
