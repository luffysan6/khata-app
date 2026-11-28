import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { resolveAttachmentUri, useAppTheme } from '@/core';
import type { TransactionType } from '@/modules/transactions';

interface CaptureAccountNoteBarProps {
  type: TransactionType;
  accountName: string;
  toAccountName: string;
  note: string;
  attachmentUri: string | null;
  onChangeNote: (value: string) => void;
  onFocusChange: (focused: boolean) => void;
  onPickAccount: (target: 'from' | 'to') => void;
  onOpenAttachment: () => void;
}

export function CaptureAccountNoteBar({
  type,
  accountName,
  toAccountName,
  note,
  attachmentUri,
  onChangeNote,
  onFocusChange,
  onPickAccount,
  onOpenAttachment,
}: CaptureAccountNoteBarProps) {
  const theme = useAppTheme();

  return (
    <>
      <View
        style={[
          styles.accountRow,
          {
            borderTopWidth: theme.touch.hairline,
            borderBottomWidth: theme.touch.hairline,
            borderColor: theme.colors.border.hairline,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => {
            Keyboard.dismiss();
            onPickAccount('from');
          }}
          style={[styles.accountButton, { minHeight: theme.touch.minTarget, paddingRight: theme.spacing.sm }]}
        >
          <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
            {type === 'transfer' ? 'From' : 'Account'}
          </Text>
          <View style={[styles.accountValueRow, { gap: theme.spacing.xs }]}>
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
              {accountName}
            </Text>
            <MaterialIcons name="chevron-right" size={18} color={theme.colors.ink.muted} />
          </View>
        </Pressable>

        {type === 'transfer' ? (
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => {
              Keyboard.dismiss();
              onPickAccount('to');
            }}
            style={[
              styles.accountButton,
              {
                minHeight: theme.touch.minTarget,
                borderLeftWidth: theme.touch.hairline,
                borderLeftColor: theme.colors.border.hairline,
                paddingLeft: theme.spacing.md,
                paddingRight: theme.spacing.xs,
              },
            ]}
          >
            <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>To</Text>
            <View style={[styles.accountValueRow, { gap: theme.spacing.xs }]}>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                {toAccountName}
              </Text>
              <MaterialIcons name="chevron-right" size={18} color={theme.colors.ink.muted} />
            </View>
          </Pressable>
        ) : null}
      </View>

      <View style={[styles.noteRow, { gap: theme.spacing.sm }]}>
        <TextInput
          value={note}
          onChangeText={onChangeNote}
          onFocus={() => onFocusChange(true)}
          onBlur={() => onFocusChange(false)}
          placeholder="Note (optional)"
          placeholderTextColor={theme.colors.ink.muted}
          returnKeyType="done"
          onSubmitEditing={() => {
            onFocusChange(false);
            Keyboard.dismiss();
          }}
          maxLength={200}
          style={[
            theme.typography.body,
            styles.noteInput,
            {
              minHeight: theme.touch.minTarget,
              paddingHorizontal: theme.spacing.md,
              borderRadius: theme.radius.compact,
              borderWidth: theme.touch.hairline,
              borderColor: theme.colors.border.hairline,
              backgroundColor: theme.colors.bg.surface,
              color: theme.colors.ink.primary,
            },
          ]}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Attach photo or receipt"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => {
            Keyboard.dismiss();
            onOpenAttachment();
          }}
          style={[
            styles.photoButton,
            {
              minWidth: theme.touch.minTarget,
              minHeight: theme.touch.minTarget,
              borderRadius: theme.radius.compact,
              backgroundColor: theme.colors.bg.surface,
              borderWidth: attachmentUri ? 1.5 : theme.touch.hairline,
              borderColor: attachmentUri ? theme.colors.border.strong : theme.colors.border.hairline,
            },
          ]}
        >
          {attachmentUri ? (
            <Image
              source={{ uri: resolveAttachmentUri(attachmentUri) ?? attachmentUri }}
              style={[styles.photoThumb, { borderRadius: theme.radius.compact }]}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
          ) : (
            <MaterialIcons name="add-a-photo" size={20} color={theme.colors.ink.secondary} />
          )}
        </Pressable>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  accountRow: { flexDirection: 'row', alignItems: 'center' },
  accountButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  accountValueRow: { flexDirection: 'row', alignItems: 'center' },
  noteRow: { flexDirection: 'row', alignItems: 'center' },
  noteInput: { flex: 1 },
  photoButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photoThumb: { width: 40, height: 40 },
});
