import { useEffect, useState, type ComponentRef, type RefObject } from 'react';
import { Keyboard, Platform, View } from 'react-native';

/**
 * Tracks the active soft keyboard height (used inside full-screen <Modal> sheets
 * where Android windowSoftInputMode="adjustResize" does not resize the dialog).
 */
export function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setHeight(e.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return height;
}

/**
 * Measures exact pixel overlap between a container View and the open keyboard.
 * Returns 0 when the OS has already resized the window above the keyboard,
 * and exact covered pixels on edge-to-edge Android or inside Modals.
 */
export function useKeyboardOverlap(
  containerRef: RefObject<ComponentRef<typeof View> | null>
): number {
  const [overlap, setOverlap] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      const keyboardTopY = e.endCoordinates.screenY;
      const node = containerRef.current;
      if (!node || typeof node.measureInWindow !== 'function') {
        setOverlap(e.endCoordinates.height);
        return;
      }
      node.measureInWindow((_x: number, y: number, _w: number, h: number) => {
        if (h <= 0) {
          setOverlap(e.endCoordinates.height);
          return;
        }
        const containerBottomY = y + h;
        const covered = Math.max(0, Math.round(containerBottomY - keyboardTopY));
        setOverlap(covered);
      });
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setOverlap(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [containerRef]);

  return overlap;
}
