import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  FloatingAddButton,
  ScreenHeader,
  SegmentedControl,
  categoryHues,
  eventBus,
  recordDiagnostic,
  useAppTheme,
} from '@/core';
import type { CategoryKind, CategoryRow } from '../schema';
import {
  createCategory,
  getAllCategories,
  setCategoryArchived,
  updateCategory,
} from '../service';
import { CategoryRowItem } from './components/CategoryRowItem';
import { CategoryFormSheet } from './sheets/CategoryFormSheet';

const KIND_OPTIONS: ReadonlyArray<{ value: CategoryKind; label: string }> = [
  { value: 'expense', label: 'Expenses' },
  { value: 'income', label: 'Income' },
];

export function CategoriesScreen() {
  const theme = useAppTheme();
  const router = useRouter();

  const [kind, setKind] = useState<CategoryKind>('expense');
  const [showArchived, setShowArchived] = useState(false);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryRow | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(categoryHues.amber);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const list = await getAllCategories(kind, showArchived);
      setCategories(list);
      setErrorMessage(null);
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('categories.load', err));
    }
  }, [kind, showArchived]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
  );

  useEffect(() => {
    const refresh = () => void loadData();
    const unsubs = [
      eventBus.on('category.updated', refresh),
      eventBus.on('transactions.bulkChanged', refresh),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadData]);

  const openCreate = () => {
    setEditingCategory(null);
    setName('');
    setColor(categoryHues.amber);
    setFormError(null);
    setSheetOpen(true);
  };

  const openEdit = (item: CategoryRow) => {
    setEditingCategory(item);
    setName(item.name);
    setColor(item.color);
    setFormError(null);
    setSheetOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    setFormError(null);
    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, {
          name: name.trim(),
          kind: editingCategory.kind,
          color,
        });
      } else {
        await createCategory({
          name: name.trim(),
          kind,
          color,
        });
      }
      setSheetOpen(false);
      await loadData();
    } catch (err: unknown) {
      setFormError(recordDiagnostic('categories.save', err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleArchive = async () => {
    if (!editingCategory) {
      return;
    }
    setSaving(true);
    try {
      await setCategoryArchived(editingCategory.id, !editingCategory.archived);
      setSheetOpen(false);
      await loadData();
    } catch (err: unknown) {
      setFormError(recordDiagnostic('categories.archive', err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safe, { backgroundColor: theme.colors.bg.canvas }]}
    >
      <ScreenHeader
        title="Categories"
        onBack={() => router.back()}
        rightSlot={
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => setShowArchived((v) => !v)}
            style={[styles.headerBtn, { paddingHorizontal: theme.spacing.md }]}
          >
            <Text style={[theme.typography.metaMedium, { color: theme.colors.accentInk }]}>
              {showArchived ? 'Hide archived' : 'Show archived'}
            </Text>
          </Pressable>
        }
      />

      <View
        style={{
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
          backgroundColor: theme.colors.bg.surface,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
        }}
      >
        <SegmentedControl options={KIND_OPTIONS} value={kind} onChange={setKind} />
      </View>

      {errorMessage ? (
        <View
          style={{
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.sm,
            backgroundColor: theme.colors.bg.surface,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.money.danger,
          }}
        >
          <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
            {errorMessage}
          </Text>
        </View>
      ) : null}

      <FlashList
        data={categories}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <CategoryRowItem item={item} onPress={openEdit} />}
        ListEmptyComponent={
          <View style={{ padding: theme.spacing.xl, gap: theme.spacing.sm }}>
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
              No categories found
            </Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 96 }}
      />

      <FloatingAddButton onPress={openCreate} accessibilityLabel="Add category" />

      <CategoryFormSheet
        visible={sheetOpen}
        editingCategory={editingCategory}
        name={name}
        color={color}
        saving={saving}
        formError={formError}
        onChangeName={setName}
        onChangeColor={setColor}
        onSave={() => void handleSave()}
        onToggleArchive={() => void handleToggleArchive()}
        onClose={() => setSheetOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  headerBtn: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
