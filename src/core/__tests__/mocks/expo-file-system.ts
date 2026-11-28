/// <reference types="node" />
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const TEST_FS_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-test-fs-'));
const DOC_DIR = path.join(TEST_FS_ROOT, 'document');
const CACHE_DIR = path.join(TEST_FS_ROOT, 'cache');

fs.mkdirSync(DOC_DIR, { recursive: true });
fs.mkdirSync(CACHE_DIR, { recursive: true });

function toFsPath(uriOrPath: string): string {
  if (uriOrPath.startsWith('file://')) {
    return fileURLToPath(uriOrPath);
  }
  return uriOrPath;
}

function joinUris(parts: Array<string | File | Directory>): string {
  if (parts.length === 0) {
    return '';
  }
  const resolvedParts = parts.map((p) => {
    if (typeof p === 'string') {
      return toFsPath(p);
    }
    return toFsPath(p.uri);
  });
  const combined = path.resolve(...resolvedParts);
  return pathToFileURL(combined).href;
}

export class Directory {
  readonly uri: string;

  constructor(...uris: Array<string | File | Directory>) {
    this.uri = joinUris(uris);
  }

  get name(): string {
    return path.basename(toFsPath(this.uri));
  }

  get exists(): boolean {
    const p = toFsPath(this.uri);
    return fs.existsSync(p) && fs.statSync(p).isDirectory();
  }

  create(options?: { intermediates?: boolean; idempotent?: boolean }): void {
    const p = toFsPath(this.uri);
    if (fs.existsSync(p)) {
      if (options?.idempotent) {
        return;
      }
      throw new Error(`Directory already exists: ${p}`);
    }
    fs.mkdirSync(p, { recursive: Boolean(options?.intermediates) });
  }

  list(): Array<Directory | File> {
    const p = toFsPath(this.uri);
    if (!fs.existsSync(p)) {
      return [];
    }
    return fs.readdirSync(p, { withFileTypes: true }).map((entry) => {
      const child = path.join(p, entry.name);
      return entry.isDirectory() ? new Directory(child) : new File(child);
    });
  }

  delete(): void {
    fs.rmSync(toFsPath(this.uri), { recursive: true, force: true });
  }
}

export class File {
  readonly uri: string;

  constructor(...uris: Array<string | File | Directory>) {
    this.uri = joinUris(uris);
  }

  get name(): string {
    return path.basename(toFsPath(this.uri));
  }

  get exists(): boolean {
    const p = toFsPath(this.uri);
    return fs.existsSync(p) && fs.statSync(p).isFile();
  }

  get parentDirectory(): Directory {
    return new Directory(path.dirname(toFsPath(this.uri)));
  }

  create(options?: { overwrite?: boolean; intermediates?: boolean }): void {
    const p = toFsPath(this.uri);
    if (options?.intermediates) {
      fs.mkdirSync(path.dirname(p), { recursive: true });
    }
    if (fs.existsSync(p) && !options?.overwrite) {
      throw new Error(`File already exists: ${p}`);
    }
    fs.writeFileSync(p, new Uint8Array(0));
  }

  async write(content: string | Uint8Array | ArrayBuffer): Promise<void> {
    this.writeSync(content);
  }

  writeSync(content: string | Uint8Array | ArrayBuffer): void {
    const p = toFsPath(this.uri);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    if (typeof content === 'string') {
      fs.writeFileSync(p, content, 'utf8');
    } else if (content instanceof ArrayBuffer) {
      fs.writeFileSync(p, new Uint8Array(content));
    } else {
      fs.writeFileSync(p, content);
    }
  }

  async text(): Promise<string> {
    return fs.readFileSync(toFsPath(this.uri), 'utf8');
  }

  textSync(): string {
    return fs.readFileSync(toFsPath(this.uri), 'utf8');
  }

  async bytes(): Promise<Uint8Array<ArrayBuffer>> {
    return this.bytesSync() as Uint8Array<ArrayBuffer>;
  }

  bytesSync(): Uint8Array {
    return new Uint8Array(fs.readFileSync(toFsPath(this.uri)));
  }

  async copy(destination: Directory | File): Promise<void> {
    const destPath =
      destination instanceof Directory
        ? path.join(toFsPath(destination.uri), this.name)
        : toFsPath(destination.uri);
    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    fs.copyFileSync(toFsPath(this.uri), destPath);
  }

  delete(): void {
    const p = toFsPath(this.uri);
    if (fs.existsSync(p)) {
      fs.unlinkSync(p);
    }
  }
}

export const Paths = {
  document: new Directory(DOC_DIR),
  cache: new Directory(CACHE_DIR),
};

export function __resetTestFilesystem(): void {
  fs.rmSync(DOC_DIR, { recursive: true, force: true });
  fs.rmSync(CACHE_DIR, { recursive: true, force: true });
  fs.mkdirSync(DOC_DIR, { recursive: true });
  fs.mkdirSync(CACHE_DIR, { recursive: true });
}
