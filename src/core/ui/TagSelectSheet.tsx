import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useAppTheme } from '../theme-hook';
import { BottomSheetModal } from './BottomSheetModal';

export interface TagSelectOption {
  id: string;
  label: string;
  color: string;
  badge?: string;
}

interface TagSelectSheetProps {
  visible: boolean;
  title?: string;
  options: readonly TagSelectOption[];
  selectedIds: readonly string[];
  onToggle: (tagId: string) => void;
  onCreateTag?: (rawName: string) => Promise<void>;
  onClose: () => void;
}

/**
 * Reusable multi-select tag picker sheet with optional inline tag creation.
 */
export function TagSelectSheet({
  visible,
  title = 'Tags',
  options,
  selectedIds,
  onToggle,
  onCreateTag,
  onClose,
}: TagSelectSheetProps) {
  const theme = useAppTheme();
  const [draftName, setDraftName] = useState('');
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedSet = new Set(selectedIds);

  const handleCreate = async () => {
    if (!onCreateTag || creating) {
      return;
    }
    const clean = draftName.trim();
    if (!clean) {
      return;
    }
    setCreating(true);
    setErrorMsg(null);
    try {
      await onCreateTag(clean);
      setDraftName('');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not add tag');
    } finally {
      setCreating(false);
    }
  };

  return (
    <BottomSheetModal visible={visible} onClose={onClose} maxHeightPercent="75%">
      <View
        style={[
          styles.header,
          {
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.md,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
          },
        ]}
      >
        <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
          {title}
        </Text>
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={onClose}
          style={[
            styles.closeBtn,
            { minHeight: theme.touch.minTarget, minWidth: theme.touch.minTarget },
          ]}
        >
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
            Done
          </Text>
        </Pressable>
      </View>

      {onCreateTag ? (
        <View
          style={[
            styles.addRow,
            {
              paddingHorizontal: theme.spacing.lg,
              paddingVertical: theme.spacing.sm,
              gap: theme.spacing.sm,
              borderBottomWidth: theme.touch.hairline,
              borderBottomColor: theme.colors.border.hairline,
            },
          ]}
        >
          <TextInput
            value={draftName}
            onChangeText={(val) => {
              setErrorMsg(null);
              setDraftName(val);
            }}
            placeholder="New #tag (e.g. work, trip)"
            placeholderTextColor={theme.colors.ink.muted}
            maxLength={32}
            returnKeyType="done"
            onSubmitEditing={handleCreate}
            style={[
              theme.typography.body,
              styles.input,
              {
                minHeight: theme.touch.minTarget,
                paddingHorizontal: theme.spacing.md,
                borderRadius: theme.radius.compact,
                backgroundColor: theme.colors.bg.subtle,
                color: theme.colors.ink.primary,
              },
            ]}
          />
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={handleCreate}
            disabled={creating || !draftName.trim()}
            style={[
              styles.addBtn,
              {
                minHeight: theme.touch.minTarget,
                paddingHorizontal: theme.spacing.md,
                borderRadius: theme.radius.compact,
                backgroundColor: theme.colors.bg.subtle,
                opacity: creating || !draftName.trim() ? 0.5 : 1,
              },
            ]}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
              Add
            </Text>
          </Pressable>
        </View>
      ) : null}

      {errorMsg ? (
        <Text
          style={[
            theme.typography.meta,
            {
              color: theme.colors.money.danger,
              paddingHorizontal: theme.spacing.lg,
              paddingTop: theme.spacing.xs,
            },
          ]}
        >
          {errorMsg}
        </Text>
      ) : null}

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}>
        {options.length === 0 ? (
          <View style={{ padding: theme.spacing.xl, alignItems: 'center' }}>
            <Text style={[theme.typography.body, { color: theme.colors.ink.muted }]}>
              No tags yet
            </Text>
          </View>
        ) : (
          options.map((opt) => {
            const selected = selectedSet.has(opt.id);
            return (
              <Pressable
                key={opt.id}
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={() => onToggle(opt.id)}
                style={[
                  styles.optionRow,
                  {
                    minHeight: theme.touch.minTarget,
                    paddingHorizontal: theme.spacing.lg,
                    borderBottomWidth: theme.touch.hairline,
                    borderBottomColor: theme.colors.border.hairline,
                    gap: theme.spacing.md,
                  },
                ]}
              >
                <View style={[styles.dot, { backgroundColor: opt.color }]} />
                <View style={styles.rowText}>
                  <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                    {`#${opt.label}`}
                  </Text>
                  {opt.badge ? (
                    <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                      {opt.badge}
                    </Text>
                  ) : null}
                </View>
                <MaterialIcons
                  name={selected ? 'check-box' : 'check-box-outline-blank'}
                  size={22}
                  color={selected ? theme.colors.accentInk : theme.colors.ink.muted}
                />
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
  },
  addBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  rowText: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
