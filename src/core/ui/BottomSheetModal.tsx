import { useEffect, useState, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useAppTheme } from '../theme-hook';
import { useKeyboardHeight } from './useKeyboardOverlap';

interface BottomSheetModalProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  maxHeightPercent?: `${number}%`;
}

export function BottomSheetModal({
  visible,
  onClose,
  children,
  maxHeightPercent = '75%',
}: BottomSheetModalProps) {
  const theme = useAppTheme();
  const keyboardHeight = useKeyboardHeight();
  const { height: windowHeight } = useWindowDimensions();

  const [rendered, setRendered] = useState(visible);
  const progress = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    if (visible) {
      setRendered(true);
      progress.value = withTiming(1, {
        duration: 200,
        easing: Easing.out(Easing.cubic),
      });
    } else if (rendered) {
      progress.value = withTiming(0, {
        duration: 150,
        easing: Easing.in(Easing.cubic),
      });
      const timer = setTimeout(() => setRendered(false), 155);
      return () => clearTimeout(timer);
    }
  }, [visible, rendered, progress]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.value) * 48 }],
    opacity: 0.4 + 0.6 * progress.value,
  }));

  if (!rendered) {
    return null;
  }

  const maxAvailableHeight =
    keyboardHeight > 0 ? Math.max(220, windowHeight - keyboardHeight - 48) : undefined;

  return (
    <Modal
      visible={rendered}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={[styles.root, { paddingBottom: keyboardHeight }]}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable style={styles.scrim} onPress={onClose} />
        </Animated.View>
        <Animated.View
          style={[
            styles.sheet,
            sheetStyle,
            {
              maxHeight: maxAvailableHeight ?? maxHeightPercent,
              backgroundColor: theme.colors.bg.surface,
              borderTopLeftRadius: theme.radius.sheet,
              borderTopRightRadius: theme.radius.sheet,
              borderTopWidth: theme.touch.hairline,
              borderLeftWidth: theme.touch.hairline,
              borderRightWidth: theme.touch.hairline,
              borderColor: theme.colors.border.hairline,
            },
          ]}
        >
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  scrim: {
    flex: 1,
  },
  sheet: {
    width: '100%',
    overflow: 'hidden',
  },
});
