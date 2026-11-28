import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

import {
  ATTACHMENTS_DIR_NAME,
  ATTACHMENTS_PREFIX,
  toPortableAttachmentKey,
} from './attachment-keys';
import { recordDiagnostic } from './diagnostics';
import { createId } from './ulid';
import { withWarmResetSuppressed } from './warm-reset';

export { toPortableAttachmentKey };

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.heic']);

function getAttachmentsDirectory(): Directory {
  const dir = new Directory(Paths.document, ATTACHMENTS_DIR_NAME);
  dir.create({ intermediates: true, idempotent: true });
  return dir;
}

function extractSafeExtension(uri: string): string {
  const withoutQuery = uri.split('?')[0] ?? '';
  const dotIdx = withoutQuery.lastIndexOf('.');
  if (dotIdx === -1) {
    return '.jpg';
  }
  const ext = withoutQuery.slice(dotIdx).toLowerCase();
  return ALLOWED_EXTENSIONS.has(ext) ? ext : '.jpg';
}

function sanitizeAttachmentFileName(keyOrName: string): string | null {
  const portable = toPortableAttachmentKey(keyOrName) ?? keyOrName;
  const trimmed = portable.startsWith(ATTACHMENTS_PREFIX)
    ? portable.slice(ATTACHMENTS_PREFIX.length)
    : portable;
  if (
    !trimmed ||
    trimmed.includes('/') ||
    trimmed.includes('\\') ||
    trimmed.includes('..')
  ) {
    return null;
  }
  const dotIdx = trimmed.lastIndexOf('.');
  if (dotIdx <= 0) {
    return null;
  }
  const ext = trimmed.slice(dotIdx).toLowerCase();
  return ALLOWED_EXTENSIONS.has(ext) ? trimmed : null;
}

/**
 * Reads binary bytes for a stored attachment key or legacy URI if the file exists.
 */
export async function readManagedAttachmentBytes(
  storedKeyOrUri: string | null | undefined
): Promise<{ key: string; bytes: Uint8Array } | null> {
  const resolved = resolveAttachmentUri(storedKeyOrUri);
  if (!resolved) {
    return null;
  }
  const portable = toPortableAttachmentKey(storedKeyOrUri);
  const fileName = portable ? sanitizeAttachmentFileName(portable) : null;
  if (!fileName) {
    return null;
  }
  try {
    const file = new File(resolved);
    if (!file.exists) {
      return null;
    }
    const bytes = await file.bytes();
    return { key: `${ATTACHMENTS_PREFIX}${fileName}`, bytes };
  } catch (err: unknown) {
    recordDiagnostic('attachments.readBytes', err);
    return null;
  }
}

/**
 * Writes raw receipt bytes from an archive into the managed `attachments/` folder.
 */
export async function writeManagedAttachmentBytes(
  keyOrFileName: string,
  bytes: Uint8Array
): Promise<string | null> {
  const fileName = sanitizeAttachmentFileName(keyOrFileName);
  if (!fileName) {
    return null;
  }
  const dir = getAttachmentsDirectory();
  const target = new File(dir, fileName);
  target.create({ overwrite: true });
  await target.write(bytes);
  return `${ATTACHMENTS_PREFIX}${fileName}`;
}

/**
 * Resolves a stored relative attachment key (`attachments/<ULID>.<ext>`) or legacy URI
 * into an absolute filesystem URI usable by Image components and File APIs.
 */
export function resolveAttachmentUri(
  storedKeyOrUri: string | null | undefined
): string | null {
  if (!storedKeyOrUri) {
    return null;
  }
  if (storedKeyOrUri.startsWith(ATTACHMENTS_PREFIX)) {
    const fileName = storedKeyOrUri.slice(ATTACHMENTS_PREFIX.length);
    return new File(getAttachmentsDirectory(), fileName).uri;
  }
  return storedKeyOrUri;
}

/**
 * Copies a captured or picked image into the app-owned `attachments/` folder
 * and returns a portable relative key (`attachments/<ULID>.<ext>`).
 */
export async function persistAttachmentFromUri(sourceUri: string): Promise<string> {
  const dir = getAttachmentsDirectory();
  const ext = extractSafeExtension(sourceUri);
  const fileName = `${createId()}${ext}`;
  const targetFile = new File(dir, fileName);
  const resolvedSource = resolveAttachmentUri(sourceUri) ?? sourceUri;
  const sourceFile = new File(resolvedSource);

  await sourceFile.copy(targetFile);
  return `${ATTACHMENTS_PREFIX}${fileName}`;
}

/**
 * Creates an independent copy of an existing managed attachment when duplicating an entry.
 */
export async function duplicateManagedAttachment(
  existingKeyOrUri: string | null | undefined
): Promise<string | null> {
  const resolved = resolveAttachmentUri(existingKeyOrUri);
  if (!resolved) {
    return null;
  }
  try {
    const sourceFile = new File(resolved);
    if (!sourceFile.exists) {
      return null;
    }
    return await persistAttachmentFromUri(resolved);
  } catch (err: unknown) {
    recordDiagnostic('attachments.duplicate', err);
    return null;
  }
}

/**
 * Deletes an attachment file only if it lives inside our app-owned `attachments/` directory.
 */
export function deleteManagedAttachment(keyOrUri: string | null | undefined): void {
  const resolved = resolveAttachmentUri(keyOrUri);
  if (!resolved) {
    return;
  }
  try {
    const dir = getAttachmentsDirectory();
    if (!resolved.startsWith(dir.uri)) {
      return;
    }
    const file = new File(resolved);
    if (file.exists) {
      file.delete();
    }
  } catch (err: unknown) {
    recordDiagnostic('attachments.delete', err);
  }
}

/**
 * Removes files in `attachments/` that are not referenced by any stored transaction (active or in trash).
 */
export async function cleanupOrphanedAttachments(
  referencedKeysOrUris: Iterable<string>
): Promise<number> {
  const keep = new Set<string>();
  for (const raw of referencedKeysOrUris) {
    if (!raw) {
      continue;
    }
    keep.add(raw);
    const portable = toPortableAttachmentKey(raw);
    if (portable) {
      keep.add(portable);
    }
    const resolved = resolveAttachmentUri(raw);
    if (resolved) {
      keep.add(resolved);
    }
  }

  const dir = getAttachmentsDirectory();
  let removed = 0;

  for (const entry of dir.list()) {
    if (!(entry instanceof File)) {
      continue;
    }
    const key = `${ATTACHMENTS_PREFIX}${entry.name}`;
    if (!keep.has(key) && !keep.has(entry.uri)) {
      try {
        entry.delete();
        removed += 1;
      } catch (err: unknown) {
        recordDiagnostic('attachments.cleanup', err);
      }
    }
  }

  return removed;
}

export type AttachmentPickResult =
  | { status: 'picked'; uri: string }
  | { status: 'canceled' }
  | { status: 'denied'; message: string };

/**
 * Launches the camera, saves a copy in `attachments/`, and returns the portable attachment key.
 */
export async function capturePhotoAttachment(): Promise<AttachmentPickResult> {
  return withWarmResetSuppressed(async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      return { status: 'denied', message: 'Camera permission is required to take a photo' };
    }

    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      allowsEditing: false,
    });

    if (res.canceled || !res.assets[0]?.uri) {
      return { status: 'canceled' };
    }

    const managedKey = await persistAttachmentFromUri(res.assets[0].uri);
    return { status: 'picked', uri: managedKey };
  });
}

/**
 * Opens the photo picker, copies the selected image into `attachments/`, and returns the portable attachment key.
 */
export async function pickGalleryAttachment(): Promise<AttachmentPickResult> {
  return withWarmResetSuppressed(async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      return { status: 'denied', message: 'Photo library permission is required to select an image' };
    }

    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      allowsEditing: false,
    });

    if (res.canceled || !res.assets[0]?.uri) {
      return { status: 'canceled' };
    }

    const managedKey = await persistAttachmentFromUri(res.assets[0].uri);
    return { status: 'picked', uri: managedKey };
  });
}
