import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { memo, useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  BottomSheetModal,
  ScreenHeader,
  SheetHeader,
  UndoBanner,
  categoryHues,
  formatMoney,
  recordDiagnostic,
  useAppTheme,
  useCurrencyConfig,
  useUndoStore,
} from '@/core';
import type { TagSummaryItem } from '../schema';
import {
  createTag,
  deleteTag,
  getTagSummaries,
  restoreTag,
  setTagArchived,
  updateTag,
} from '../service';

const PALETTE = Object.values(categoryHues);

const TagSummaryRow = memo(function TagSummaryRow({
  item,
  onPress,
}: {
  item: TagSummaryItem;
  onPress: (item: TagSummaryItem) => void;
}) {
  const theme = useAppTheme();

  const metaParts: string[] = [
    item.transactionCount === 1 ? '1 entry' : `${item.transactionCount} entries`,
  ];
  if (item.reimbursable) {
    metaParts.push('Reimbursable');
  }
  if (item.archived) {
    metaParts.push('Archived');
  }

  return (
    <Pressable
      accessibilityRole="button"
      android_ripple={{ color: theme.colors.ripple }}
      onPress={() => onPress(item)}
      style={[
        styles.row,
        {
          minHeight: 60,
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
      <View style={styles.rowMiddle}>
        <Text
          numberOfLines={1}
          style={[
            theme.typography.bodyMedium,
            { color: item.archived ? theme.colors.ink.muted : theme.colors.ink.primary },
          ]}
        >
          {`#${item.name}`}
        </Text>
        <Text
          numberOfLines={1}
          style={[theme.typography.meta, { color: theme.colors.ink.muted, marginTop: theme.spacing.xs }]}
        >
          {metaParts.join(' · ')}
        </Text>
      </View>
      <Text
        style={[
          theme.typography.bodyMedium,
          theme.typography.amountTabular,
          { color: theme.colors.ink.primary, textAlign: 'right' },
        ]}
      >
        {formatMoney(item.totalExpenseMinor)}
      </Text>
    </Pressable>
  );
});

export function TagsScreen() {
  const theme = useAppTheme();
  useCurrencyConfig();
  const router = useRouter();

  const [showArchived, setShowArchived] = useState(false);
  const [items, setItems] = useState<TagSummaryItem[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<TagSummaryItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formColor, setFormColor] = useState<string>(PALETTE[0]);
  const [formReimbursable, setFormReimbursable] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadTags = useCallback(async () => {
    try {
      setLoadError(null);
      const rows = await getTagSummaries(showArchived);
      setItems(rows);
    } catch (err: unknown) {
      setLoadError(recordDiagnostic('tags.load', err));
    }
  }, [showArchived]);

  useFocusEffect(
    useCallback(() => {
      loadTags();
    }, [loadTags])
  );

  const openCreate = () => {
    setEditing(null);
    setFormName('');
    setFormColor(PALETTE[items.length % PALETTE.length] ?? PALETTE[0]);
    setFormReimbursable(false);
    setFormError(null);
    setSheetOpen(true);
  };

  const openEdit = useCallback((row: TagSummaryItem) => {
    setEditing(row);
    setFormName(row.name);
    setFormColor(row.color);
    setFormReimbursable(row.reimbursable);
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
        await updateTag(editing.id, {
          name: formName,
          color: formColor,
          reimbursable: formReimbursable,
        });
      } else {
        await createTag({
          name: formName,
          color: formColor,
          reimbursable: formReimbursable,
        });
      }
      setSheetOpen(false);
      await loadTags();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Could not save tag');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editing) {
      return;
    }
    const targetId = editing.id;
    try {
      const deleted = await deleteTag(targetId);
      setSheetOpen(false);
      await loadTags();
      if (deleted) {
        useUndoStore.getState().showUndo(`#${editing.name} deleted`, async () => {
          await restoreTag(targetId);
          await loadTags();
        });
      }
    } catch (err: unknown) {
      setFormError(recordDiagnostic('tags.delete', err));
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}>
      <ScreenHeader
        title="Tags"
        onBack={() => router.back()}
        rightSlot={
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={openCreate}
            style={[
              styles.actionBtn,
              { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm },
            ]}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
              Add
            </Text>
          </Pressable>
        }
      />

      <View
        style={[
          styles.filterBar,
          {
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.sm,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
          },
        ]}
      >
        <Text style={[theme.typography.meta, { color: theme.colors.ink.muted, flex: 1 }]}>
          Type #tag in notes or attach tags in entry detail.
        </Text>
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => setShowArchived((prev) => !prev)}
          style={[styles.actionBtn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
        >
          <Text style={[theme.typography.meta, { color: theme.colors.accentInk }]}>
            {showArchived ? 'Hide archived' : 'Show archived'}
          </Text>
        </Pressable>
      </View>

      {loadError ? (
        <Text
          style={[
            theme.typography.meta,
            { color: theme.colors.money.danger, paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.xs },
          ]}
        >
          {loadError}
        </Text>
      ) : null}

      <View style={styles.listWrap}>
        <FlashList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <TagSummaryRow item={item} onPress={openEdit} />}
          contentContainerStyle={{ paddingBottom: 32 }}
          ListEmptyComponent={
            <View style={[styles.empty, { padding: theme.spacing.xxl, gap: theme.spacing.md }]}>
              <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                No tags yet
              </Text>
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={openCreate}
                style={[styles.actionBtn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.lg }]}
              >
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                  Create tag
                </Text>
              </Pressable>
            </View>
          }
        />
      </View>

      <BottomSheetModal visible={sheetOpen} onClose={() => setSheetOpen(false)} maxHeightPercent="85%">
        <SheetHeader
          title={editing ? 'Edit tag' : 'New tag'}
          onClose={() => setSheetOpen(false)}
          closeLabel="Close"
        />

        <ScrollView keyboardShouldPersistTaps="handled">
          <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
            <TextInput
              value={formName}
              onChangeText={setFormName}
              placeholder="Tag name (e.g. goa-trip, work)"
              placeholderTextColor={theme.colors.ink.muted}
              maxLength={32}
              style={[
                theme.typography.body,
                {
                  minHeight: theme.touch.minTarget,
                  paddingHorizontal: theme.spacing.md,
                  borderRadius: theme.radius.compact,
                  borderWidth: theme.touch.hairline,
                  borderColor: theme.colors.border.hairline,
                  backgroundColor: theme.colors.bg.subtle,
                  color: theme.colors.ink.primary,
                },
              ]}
            />

            <View style={[styles.paletteRow, { gap: theme.spacing.sm }]}>
              {PALETTE.map((hex) => {
                const selected = formColor === hex;
                return (
                  <Pressable
                    key={hex}
                    accessibilityRole="button"
                    accessibilityLabel={`Select color ${hex}`}
                    android_ripple={{ color: theme.colors.ripple }}
                    onPress={() => setFormColor(hex)}
                    style={[
                      styles.swatch,
                      {
                        borderRadius: theme.radius.compact,
                        borderWidth: selected ? 1.5 : theme.touch.hairline,
                        borderColor: selected
                          ? theme.colors.border.strong
                          : theme.colors.border.hairline,
                        backgroundColor: selected
                          ? theme.colors.bg.subtle
                          : theme.colors.bg.surface,
                      },
                    ]}
                  >
                    <View style={[styles.swatchDot, { backgroundColor: hex }]} />
                  </Pressable>
                );
              })}
            </View>

            <View style={[styles.switchRow, { minHeight: theme.touch.minTarget }]}>
              <View style={{ flex: 1, paddingRight: theme.spacing.md }}>
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                  Reimbursable / shared
                </Text>
                <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                  Allow excluding tagged spend from insights and searches
                </Text>
              </View>
              <Switch
                value={formReimbursable}
                onValueChange={setFormReimbursable}
                trackColor={{ false: theme.colors.bg.subtle, true: theme.colors.accent }}
                thumbColor={theme.colors.bg.surface}
              />
            </View>

            {formError ? (
              <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
                {formError}
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.rippleOnAccent }}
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
              <View style={[styles.editFooter, { gap: theme.spacing.md }]}>
                <Pressable
                  accessibilityRole="button"
                  android_ripple={{ color: theme.colors.ripple }}
                  onPress={async () => {
                    await setTagArchived(editing.id, !editing.archived);
                    setSheetOpen(false);
                    await loadTags();
                  }}
                  style={[styles.actionBtn, { minHeight: theme.touch.minTarget, flex: 1 }]}
                >
                  <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.secondary }]}>
                    {editing.archived ? 'Unarchive' : 'Archive'}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  android_ripple={{ color: theme.colors.ripple }}
                  onPress={handleDelete}
                  style={[styles.actionBtn, { minHeight: theme.touch.minTarget, flex: 1 }]}
                >
                  <Text style={[theme.typography.bodyMedium, { color: theme.colors.money.danger }]}>
                    Delete
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        </ScrollView>
      </BottomSheetModal>

      <UndoBanner bottomOffset={16} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  filterBar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  listWrap: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  rowMiddle: { flex: 1 },
  empty: { alignItems: 'center', justifyContent: 'center' },
  paletteRow: { flexDirection: 'row', flexWrap: 'wrap' },
  swatch: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  swatchDot: { width: 12, height: 12, borderRadius: 6 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  primaryBtn: { width: '100%', alignItems: 'center', justifyContent: 'center' },
  actionBtn: { alignItems: 'center', justifyContent: 'center' },
  editFooter: { flexDirection: 'row', alignItems: 'center' },
});
