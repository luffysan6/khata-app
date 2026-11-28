import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { resolveAttachmentUri, useAppTheme } from '@/core';

interface DetailActionsSectionProps {
  attachmentUri: string | null;
  note: string;
  errorMsg: string | null;
  saving: boolean;
  onOpenViewer: () => void;
  onChangeNote: (text: string) => void;
  onFocusNote: () => void;
  onSave: () => void;
  onOpenDelete: () => void;
}

export function DetailActionsSection({
  attachmentUri,
  note,
  errorMsg,
  saving,
  onOpenViewer,
  onChangeNote,
  onFocusNote,
  onSave,
  onOpenDelete,
}: DetailActionsSectionProps) {
  const theme = useAppTheme();

  return (
    <>
      {attachmentUri ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View full receipt image"
          onPress={onOpenViewer}
          style={[
            styles.previewWrap,
            {
              borderRadius: theme.radius.compact,
              borderWidth: theme.touch.hairline,
              borderColor: theme.colors.border.hairline,
              backgroundColor: theme.colors.bg.surface,
            },
          ]}
        >
          <Image
            source={{ uri: resolveAttachmentUri(attachmentUri) ?? attachmentUri }}
            style={styles.previewImage}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
        </Pressable>
      ) : null}

      <View style={{ gap: theme.spacing.sm }}>
        <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>Note</Text>
        <TextInput
          value={note}
          onChangeText={onChangeNote}
          onFocus={onFocusNote}
          placeholder="Note (optional)"
          placeholderTextColor={theme.colors.ink.muted}
          maxLength={200}
          style={[
            theme.typography.body,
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
      </View>

      {errorMsg ? (
        <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
          {errorMsg}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        android_ripple={{ color: theme.colors.rippleOnAccent }}
        onPress={onSave}
        disabled={saving}
        style={[
          styles.saveBtn,
          {
            minHeight: 52,
            borderRadius: theme.radius.control,
            backgroundColor: theme.colors.accent,
            opacity: saving ? 0.7 : 1,
          },
        ]}
      >
        <Text style={[theme.typography.bodyMedium, { color: theme.colors.onAccent }]}>
          {saving ? 'Saving' : 'Save'}
        </Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        android_ripple={{ color: theme.colors.ripple }}
        onPress={onOpenDelete}
        style={[styles.deleteBtn, { minHeight: theme.touch.minTarget }]}
      >
        <Text style={[theme.typography.bodyMedium, { color: theme.colors.money.danger }]}>
          Delete entry
        </Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  previewWrap: { width: '100%', height: 180, overflow: 'hidden' },
  previewImage: { width: '100%', height: '100%' },
  saveBtn: { width: '100%', alignItems: 'center', justifyContent: 'center' },
  deleteBtn: { alignItems: 'center', justifyContent: 'center' },
});
