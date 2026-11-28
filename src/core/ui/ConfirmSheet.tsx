import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../theme-hook';
import { BottomSheetModal } from './BottomSheetModal';

interface ConfirmSheetProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  busy?: boolean;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmSheet({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  busy = false,
  destructive = true,
  onCancel,
  onConfirm,
}: ConfirmSheetProps) {
  const theme = useAppTheme();

  return (
    <BottomSheetModal visible={visible} onClose={onCancel}>
      <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
        <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
          {title}
        </Text>
        <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
          {message}
        </Text>
        <View style={[styles.actions, { gap: theme.spacing.md }]}>
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={onCancel}
            style={[
              styles.btn,
              { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.md },
            ]}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.secondary }]}>
              {cancelLabel}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={onConfirm}
            disabled={busy}
            style={[
              styles.btn,
              { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.md },
            ]}
          >
            <Text
              style={[
                theme.typography.bodyMedium,
                { color: destructive ? theme.colors.money.danger : theme.colors.accentInk },
              ]}
            >
              {confirmLabel}
            </Text>
          </Pressable>
        </View>
      </View>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  btn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
