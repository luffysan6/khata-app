import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import {
  BottomSheetModal,
  ColorSwatchGrid,
  SheetHeader,
  categoryHues,
  useAppTheme,
} from '@/core';
import type { TagSummaryItem } from '../../schema';

interface TagFormSheetProps {
  visible: boolean;
  editingTag: TagSummaryItem | null;
  name: string;
  color: string;
  reimbursable: boolean;
  saving: boolean;
  formError: string | null;
  onChangeName: (value: string) => void;
  onChangeColor: (hex: string) => void;
  onChangeReimbursable: (value: boolean) => void;
  onSave: () => void;
  onToggleArchive: () => void;
  onDelete: () => void;
  onClose: () => void;
}

const TAG_PALETTE = Object.values(categoryHues);

export function TagFormSheet({
  visible,
  editingTag,
  name,
  color,
  reimbursable,
  saving,
  formError,
  onChangeName,
  onChangeColor,
  onChangeReimbursable,
  onSave,
  onToggleArchive,
  onDelete,
  onClose,
}: TagFormSheetProps) {
  const theme = useAppTheme();

  return (
    <BottomSheetModal visible={visible} onClose={onClose} maxHeightPercent="80%">
      <SheetHeader
        title={editingTag ? 'Edit tag' : 'New tag'}
        onClose={onClose}
        closeLabel="Close"
      />

      <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
        <TextInput
          value={name}
          onChangeText={onChangeName}
          placeholder="Tag name (e.g. client-trip)"
          placeholderTextColor={theme.colors.ink.muted}
          autoCapitalize="none"
          maxLength={32}
          style={[
            styles.input,
            theme.typography.body,
            {
              color: theme.colors.ink.primary,
              backgroundColor: theme.colors.bg.subtle,
              borderColor: theme.colors.border.hairline,
              borderWidth: theme.touch.hairline,
              borderRadius: theme.radius.compact,
              paddingHorizontal: theme.spacing.md,
            },
          ]}
        />

        <ColorSwatchGrid colors={TAG_PALETTE} selectedColor={color} onSelect={onChangeColor} />

        <View style={styles.switchRow}>
          <View style={{ flex: 1, paddingRight: theme.spacing.md }}>
            <Text style={[theme.typography.body, { color: theme.colors.ink.primary }]}>
              Reimbursable
            </Text>
            <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
              Can be excluded from personal spend Insights reports
            </Text>
          </View>
          <Switch
            value={reimbursable}
            onValueChange={onChangeReimbursable}
            trackColor={{ false: theme.colors.border.hairline, true: theme.colors.accent }}
            thumbColor={theme.colors.bg.surface}
          />
        </View>

        {formError ? (
          <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
            {formError}
          </Text>
        ) : null}

        <View style={[styles.actions, { gap: theme.spacing.sm, marginTop: theme.spacing.xs }]}>
          {editingTag ? (
            <>
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={onToggleArchive}
                disabled={saving}
                style={[
                  styles.secondaryBtn,
                  {
                    minHeight: theme.touch.minTarget,
                    paddingHorizontal: theme.spacing.md,
                    borderRadius: theme.radius.control,
                    borderWidth: theme.touch.hairline,
                    borderColor: theme.colors.border.hairline,
                  },
                ]}
              >
                <Text style={[theme.typography.metaMedium, { color: theme.colors.ink.secondary }]}>
                  {editingTag.archived ? 'Restore' : 'Archive'}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={onDelete}
                disabled={saving}
                style={[
                  styles.secondaryBtn,
                  {
                    minHeight: theme.touch.minTarget,
                    paddingHorizontal: theme.spacing.md,
                    borderRadius: theme.radius.control,
                    borderWidth: theme.touch.hairline,
                    borderColor: theme.colors.money.danger,
                  },
                ]}
              >
                <Text style={[theme.typography.metaMedium, { color: theme.colors.money.danger }]}>
                  Delete
                </Text>
              </Pressable>
            </>
          ) : null}

          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.rippleOnAccent }}
            onPress={onSave}
            disabled={saving}
            style={[
              styles.saveBtn,
              {
                flex: 1,
                minHeight: theme.touch.minTarget,
                borderRadius: theme.radius.control,
                backgroundColor: theme.colors.accent,
                opacity: saving ? 0.6 : 1,
              },
            ]}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.onAccent }]}>
              {saving ? 'Saving...' : 'Save tag'}
            </Text>
          </Pressable>
        </View>
      </View>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  input: {
    height: 48,
  },
  switchRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  secondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
