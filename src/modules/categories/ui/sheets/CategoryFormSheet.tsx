import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  BottomSheetModal,
  ColorSwatchGrid,
  SheetHeader,
  categoryHues,
  useAppTheme,
} from '@/core';
import type { CategoryRow } from '../../schema';

interface CategoryFormSheetProps {
  visible: boolean;
  editingCategory: CategoryRow | null;
  name: string;
  color: string;
  saving: boolean;
  formError: string | null;
  onChangeName: (value: string) => void;
  onChangeColor: (hex: string) => void;
  onSave: () => void;
  onToggleArchive: () => void;
  onClose: () => void;
}

const CATEGORY_PALETTE = Object.values(categoryHues);

export function CategoryFormSheet({
  visible,
  editingCategory,
  name,
  color,
  saving,
  formError,
  onChangeName,
  onChangeColor,
  onSave,
  onToggleArchive,
  onClose,
}: CategoryFormSheetProps) {
  const theme = useAppTheme();

  return (
    <BottomSheetModal visible={visible} onClose={onClose} maxHeightPercent="75%">
      <SheetHeader
        title={editingCategory ? 'Edit category' : 'New category'}
        onClose={onClose}
        closeLabel="Close"
      />

      <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
        <TextInput
          value={name}
          onChangeText={onChangeName}
          placeholder="Category name"
          placeholderTextColor={theme.colors.ink.muted}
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

        <ColorSwatchGrid colors={CATEGORY_PALETTE} selectedColor={color} onSelect={onChangeColor} />

        {formError ? (
          <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
            {formError}
          </Text>
        ) : null}

        <View style={[styles.actions, { gap: theme.spacing.md, marginTop: theme.spacing.xs }]}>
          {editingCategory ? (
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={onToggleArchive}
              disabled={saving}
              style={[
                styles.secondaryBtn,
                {
                  minHeight: theme.touch.minTarget,
                  paddingHorizontal: theme.spacing.lg,
                  borderRadius: theme.radius.control,
                  borderWidth: theme.touch.hairline,
                  borderColor: theme.colors.border.hairline,
                },
              ]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.secondary }]}>
                {editingCategory.archived ? 'Restore' : 'Archive'}
              </Text>
            </Pressable>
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
              {saving ? 'Saving...' : 'Save category'}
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
