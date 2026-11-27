import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { recordDiagnostic } from '../diagnostics';
import { useAppTheme } from '../theme-hook';
import { useUndoStore } from '../undo-store';

interface UndoBannerProps {
  bottomOffset?: number;
}

/**
 * Non-blocking bottom undo strip without shadows, gradients, or bounce animations.
 */
export function UndoBanner({ bottomOffset = 16 }: UndoBannerProps) {
  const theme = useAppTheme();
  const current = useUndoStore((s) => s.current);
  const dismissUndo = useUndoStore((s) => s.dismissUndo);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!current) {
      return;
    }
    const remaining = Math.max(0, current.expiresAt - Date.now());
    const timer = setTimeout(() => {
      dismissUndo(current.id);
    }, remaining);
    return () => clearTimeout(timer);
  }, [current, dismissUndo]);

  if (!current) {
    return null;
  }

  const handleUndo = async () => {
    if (busy) {
      return;
    }
    setBusy(true);
    const item = current;
    dismissUndo(item.id);
    try {
      await item.onUndo();
    } catch (err: unknown) {
      recordDiagnostic('undo', err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          bottom: bottomOffset,
          paddingHorizontal: theme.spacing.lg,
        },
      ]}
    >
      <View
        style={[
          styles.banner,
          {
            minHeight: theme.touch.minTarget,
            paddingLeft: theme.spacing.lg,
            paddingRight: theme.spacing.xs,
            borderRadius: theme.radius.control,
            backgroundColor: theme.colors.accent,
            borderWidth: theme.touch.hairline,
            borderColor: theme.colors.border.strong,
            gap: theme.spacing.xs,
          },
        ]}
      >
        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          style={[
            theme.typography.body,
            styles.message,
            { color: theme.colors.onAccent },
          ]}
        >
          {current.message}
        </Text>

        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.rippleOnAccent }}
          onPress={handleUndo}
          disabled={busy}
          style={[
            styles.actionBtn,
            {
              minHeight: theme.touch.minTarget,
              paddingHorizontal: theme.spacing.md,
              borderRadius: theme.radius.compact,
            },
          ]}
        >
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.onAccent }]}>
            {current.undoLabel}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss undo"
          android_ripple={{ color: theme.colors.rippleOnAccent }}
          onPress={() => dismissUndo(current.id)}
          style={[
            styles.closeBtn,
            { minWidth: theme.touch.minTarget, minHeight: theme.touch.minTarget },
          ]}
        >
          <MaterialIcons name="close" size={18} color={theme.colors.onAccent} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 20,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  message: {
    flex: 1,
  },
  actionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
