import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { memo, useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomSheetModal, SegmentedControl, categoryHues, useAppTheme } from '@/core';
import type { CategoryKind, CategoryRow } from '../schema';
import {
  createCategory,
  getAllCategories,
  setCategoryArchived,
  updateCategory,
} from '../service';

const KIND_OPTIONS: ReadonlyArray<{ value: CategoryKind; label: string }> = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
];

const PALETTE = Object.values(categoryHues);

const CategoryRowItem = memo(function CategoryRowItem({
  item,
  onPress,
}: {
  item: CategoryRow;
  onPress: (item: CategoryRow) => void;
}) {
  const theme = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      android_ripple={{ color: theme.colors.ripple }}
      onPress={() => onPress(item)}
      style={[
        styles.row,
        {
          minHeight: theme.touch.minTarget,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
          backgroundColor: theme.colors.bg.surface,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
          gap: theme.spacing.md,
        },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: item.color }]} />
      <Text
        style={[
          theme.typography.bodyMedium,
          styles.rowLabel,
          { color: item.archived ? theme.colors.ink.muted : theme.colors.ink.primary },
        ]}
      >
        {item.name}
      </Text>
      {item.archived ? (
        <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
          Archived
        </Text>
      ) : null}
    </Pressable>
  );
});

export function CategoriesScreen() {
  const theme = useAppTheme();
  const router = useRouter();

  const [kind, setKind] = useState<CategoryKind>('expense');
  const [showArchived, setShowArchived] = useState(false);
  const [items, setItems] = useState<CategoryRow[]>([]);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [formName, setFormName] = useState('');
  const [formColor, setFormColor] = useState<string>(PALETTE[0]);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    const rows = await getAllCategories(kind, showArchived);
    setItems(rows);
  }, [kind, showArchived]);

  useFocusEffect(
    useCallback(() => {
      loadData().catch(() => undefined);
    }, [loadData])
  );

  const openCreate = () => {
    setEditing(null);
    setFormName('');
    setFormColor(PALETTE[0]);
    setFormError(null);
    setSheetOpen(true);
  };

  const openEdit = useCallback((row: CategoryRow) => {
    setEditing(row);
    setFormName(row.name);
    setFormColor(row.color);
    setFormError(null);
    setSheetOpen(true);
  }, []);

  const handleSave = async () => {
    if (saving) {
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        await updateCategory(editing.id, {
          name: formName,
          kind: editing.kind,
          color: formColor,
        });
      } else {
        await createCategory({
          name: formName,
          kind,
          color: formColor,
        });
      }
      setSheetOpen(false);
      await loadData();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Could not save category');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleArchive = async () => {
    if (!editing) {
      return;
    }
    await setCategoryArchived(editing.id, !editing.archived);
    setSheetOpen(false);
    await loadData();
  };

  const renderItem = useCallback(
    ({ item }: { item: CategoryRow }) => <CategoryRowItem item={item} onPress={openEdit} />,
    [openEdit]
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}>
      <View
        style={[
          styles.header,
          {
            paddingHorizontal: theme.spacing.md,
            backgroundColor: theme.colors.bg.surface,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => router.back()}
          style={[styles.barBtn, { minWidth: theme.touch.minTarget, minHeight: theme.touch.minTarget }]}
        >
          <MaterialIcons name="arrow-back" size={22} color={theme.colors.ink.primary} />
        </Pressable>
        <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
          Categories
        </Text>
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={openCreate}
          style={[styles.barBtn, { minWidth: theme.touch.minTarget, minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
        >
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
            Add
          </Text>
        </Pressable>
      </View>

      <View
        style={{
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
          gap: theme.spacing.sm,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
        }}
      >
        <SegmentedControl options={KIND_OPTIONS} value={kind} onChange={setKind} />
        <View style={styles.filterBar}>
          <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
            {`${items.length} categories`}
          </Text>
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => setShowArchived((prev) => !prev)}
            style={[styles.barBtn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
          >
            <Text style={[theme.typography.meta, { color: theme.colors.accentInk }]}>
              {showArchived ? 'Hide archived' : 'Show archived'}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.listWrap}>
        <FlashList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 32 }}
        />
      </View>

      <BottomSheetModal visible={sheetOpen} onClose={() => setSheetOpen(false)}>
        <ScrollView keyboardShouldPersistTaps="handled">
          <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
            <View style={styles.sheetHeader}>
              <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
                {editing ? 'Edit category' : 'New category'}
              </Text>
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={() => setSheetOpen(false)}
                style={[styles.barBtn, { minHeight: theme.touch.minTarget }]}
              >
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                  Close
                </Text>
              </Pressable>
            </View>

            <View style={{ gap: theme.spacing.xs }}>
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>Name</Text>
              <TextInput
                value={formName}
                onChangeText={setFormName}
                placeholder="Groceries"
                placeholderTextColor={theme.colors.ink.muted}
                maxLength={32}
                style={[
                  theme.typography.body,
                  {
                    minHeight: theme.touch.minTarget,
                    paddingHorizontal: theme.spacing.md,
                    borderRadius: theme.radius.compact,
                    backgroundColor: theme.colors.bg.subtle,
                    color: theme.colors.ink.primary,
                  },
                ]}
              />
            </View>

            <View style={{ gap: theme.spacing.sm }}>
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                Color dot
              </Text>
              <View style={[styles.paletteRow, { gap: theme.spacing.sm }]}>
                {PALETTE.map((hex) => {
                  const selected = hex === formColor;
                  return (
                    <Pressable
                      key={hex}
                      accessibilityRole="button"
                      android_ripple={{ color: theme.colors.ripple }}
                      onPress={() => setFormColor(hex)}
                      style={[
                        styles.swatch,
                        {
                          borderRadius: theme.radius.compact,
                          borderWidth: selected ? 2 : theme.touch.hairline,
                          borderColor: selected
                            ? theme.colors.accent
                            : theme.colors.border.hairline,
                        },
                      ]}
                    >
                      <View style={[styles.swatchDot, { backgroundColor: hex }]} />
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {formError ? (
              <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
                {formError}
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
              onPress={handleSave}
              disabled={saving}
              style={[
                styles.primaryBtn,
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

            {editing ? (
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={handleToggleArchive}
                style={[styles.barBtn, { minHeight: theme.touch.minTarget }]}
              >
                <Text
                  style={[
                    theme.typography.bodyMedium,
                    {
                      color: editing.archived
                        ? theme.colors.accentInk
                        : theme.colors.money.danger,
                    },
                  ]}
                >
                  {editing.archived ? 'Restore category' : 'Archive category'}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </ScrollView>
      </BottomSheetModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
  },
  barBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listWrap: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  rowLabel: {
    flex: 1,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  paletteRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  swatch: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  primaryBtn: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
