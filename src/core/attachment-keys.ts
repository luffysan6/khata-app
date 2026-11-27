export const ATTACHMENTS_DIR_NAME = 'attachments';
export const ATTACHMENTS_PREFIX = `${ATTACHMENTS_DIR_NAME}/`;

/**
 * Normalizes a managed attachment URI or key into a portable relative key (`attachments/<ULID>.<ext>`).
 * Pure string helper safe to run outside React Native / Expo native runtimes.
 */
export function toPortableAttachmentKey(
  storedKeyOrUri: string | null | undefined
): string | null {
  if (!storedKeyOrUri) {
    return null;
  }
  if (storedKeyOrUri.startsWith(ATTACHMENTS_PREFIX)) {
    return storedKeyOrUri;
  }
  const marker = `/${ATTACHMENTS_PREFIX}`;
  const idx = storedKeyOrUri.lastIndexOf(marker);
  if (idx !== -1) {
    const fileName = storedKeyOrUri.slice(idx + marker.length).split('?')[0];
    if (fileName) {
      return `${ATTACHMENTS_PREFIX}${fileName}`;
    }
  }
  return storedKeyOrUri;
}
