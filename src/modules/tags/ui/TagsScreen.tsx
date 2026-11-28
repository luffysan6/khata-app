import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  FloatingAddButton,
  ScreenHeader,
  UndoBanner,
  categoryHues,
  eventBus,
  recordDiagnostic,
  useAppTheme,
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
import { TagSummaryRow } from './components/TagSummaryRow';
import { TagFormSheet } from './sheets/TagFormSheet';

export function TagsScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const showUndo = useUndoStore((s) => s.showUndo);

  const [tags, setTags] = useState<TagSummaryItem[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<TagSummaryItem | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(categoryHues.slate);
  const [reimbursable, setReimbursable] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadTags = useCallback(async () => {
    try {
      const list = await getTagSummaries(showArchived);
      setTags(list);
      setErrorMessage(null);
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('tags.load', err));
    }
  }, [showArchived]);

  useFocusEffect(
    useCallback(() => {
      void loadTags();
    }, [loadTags])
  );

  useEffect(() => {
    const refresh = () => void loadTags();
    const unsubs = [
      eventBus.on('tag.updated', refresh),
      eventBus.on('transaction.created', refresh),
      eventBus.on('transaction.updated', refresh),
      eventBus.on('transaction.deleted', refresh),
      eventBus.on('transactions.bulkChanged', refresh),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadTags]);

  const openCreate = () => {
    setEditingTag(null);
    setName('');
    setColor(categoryHues.slate);
    setReimbursable(false);
    setFormError(null);
    setSheetOpen(true);
  };

  const openEdit = (item: TagSummaryItem) => {
    setEditingTag(item);
    setName(item.name);
    setColor(item.color);
    setReimbursable(item.reimbursable);
    setFormError(null);
    setSheetOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    setFormError(null);
    try {
      if (editingTag) {
        await updateTag(editingTag.id, { name, color, reimbursable });
      } else {
        await createTag({ name, color, reimbursable });
      }
      setSheetOpen(false);
      await loadTags();
    } catch (err: unknown) {
      setFormError(recordDiagnostic('tags.save', err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleArchive = async () => {
    if (!editingTag) {
      return;
    }
    setSaving(true);
    try {
      await setTagArchived(editingTag.id, !editingTag.archived);
      setSheetOpen(false);
      await loadTags();
    } catch (err: unknown) {
      setFormError(recordDiagnostic('tags.archive', err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingTag) {
      return;
    }
    const id = editingTag.id;
    setSaving(true);
    try {
      const removed = await deleteTag(id);
      setSheetOpen(false);
      if (removed) {
        await loadTags();
        showUndo(`#${editingTag.name} deleted`, async () => {
          await restoreTag(id);
          await loadTags();
        });
      }
    } catch (err: unknown) {
      setFormError(recordDiagnostic('tags.delete', err));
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
        title="Tags"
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
        data={tags}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <TagSummaryRow item={item} onPress={openEdit} />}
        ListEmptyComponent={
          <View style={{ padding: theme.spacing.xl, gap: theme.spacing.sm }}>
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
              No tags yet
            </Text>
            <Text style={[theme.typography.body, { color: theme.colors.ink.muted }]}>
              Add #hashtags in your notes or tap + here to track trips, reimbursements, or projects.
            </Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 96 }}
      />

      <FloatingAddButton onPress={openCreate} accessibilityLabel="Add tag" />

      <TagFormSheet
        visible={sheetOpen}
        editingTag={editingTag}
        name={name}
        color={color}
        reimbursable={reimbursable}
        saving={saving}
        formError={formError}
        onChangeName={setName}
        onChangeColor={setColor}
        onChangeReimbursable={setReimbursable}
        onSave={() => void handleSave()}
        onToggleArchive={() => void handleToggleArchive()}
        onDelete={() => void handleDelete()}
        onClose={() => setSheetOpen(false)}
      />

      <UndoBanner bottomOffset={88} />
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
