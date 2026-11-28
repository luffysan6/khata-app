import { useCallback, useEffect, useRef, useState } from 'react';

import {
  capturePhotoAttachment,
  deleteManagedAttachment,
  pickGalleryAttachment,
} from '../attachments';

interface UseStagedAttachmentOptions {
  onDenied?: (message: string) => void;
  onChanged?: () => void;
}

/**
 * Manages receipt photo staging (camera/gallery/removal) and cleans up uncommitted
 * temporary managed files on unmount or reset.
 */
export function useStagedAttachment({ onDenied, onChanged }: UseStagedAttachmentOptions = {}) {
  const [attachmentUri, setAttachmentUri] = useState<string | null>(null);
  const stagedRef = useRef<string | null>(null);

  const cleanupStaged = useCallback(() => {
    if (stagedRef.current) {
      deleteManagedAttachment(stagedRef.current);
      stagedRef.current = null;
    }
  }, []);

  useEffect(() => cleanupStaged, [cleanupStaged]);

  const applyStaged = useCallback(
    (nextUri: string) => {
      if (stagedRef.current && stagedRef.current !== nextUri) {
        deleteManagedAttachment(stagedRef.current);
      }
      stagedRef.current = nextUri;
      setAttachmentUri(nextUri);
      onChanged?.();
    },
    [onChanged]
  );

  const takePhoto = useCallback(async () => {
    const res = await capturePhotoAttachment();
    if (res.status === 'picked') {
      applyStaged(res.uri);
    } else if (res.status === 'denied') {
      onDenied?.(res.message);
    }
  }, [applyStaged, onDenied]);

  const chooseGallery = useCallback(async () => {
    const res = await pickGalleryAttachment();
    if (res.status === 'picked') {
      applyStaged(res.uri);
    } else if (res.status === 'denied') {
      onDenied?.(res.message);
    }
  }, [applyStaged, onDenied]);

  const removeAttachment = useCallback(() => {
    cleanupStaged();
    setAttachmentUri(null);
    onChanged?.();
  }, [cleanupStaged, onChanged]);

  const commitStaged = useCallback(() => {
    stagedRef.current = null;
  }, []);

  const resetWithPersisted = useCallback(
    (persistedUri: string | null) => {
      cleanupStaged();
      setAttachmentUri(persistedUri);
    },
    [cleanupStaged]
  );

  return {
    attachmentUri,
    setAttachmentUri,
    takePhoto,
    chooseGallery,
    removeAttachment,
    commitStaged,
    cleanupStaged,
    resetWithPersisted,
  };
}
