import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  PickerSheet,
  ScreenHeader,
  SegmentedControl,
  formatMoney,
  recordDiagnostic,
  useAppTheme,
  useCurrencyConfig,
  type PickerOption,
} from '@/core';
import { getActiveAccounts, type AccountRow } from '@/modules/accounts';
import { getActiveCategories, type CategoryRow } from '@/modules/categories';
import type { CsvColumnMapping } from '../csv';
import type { ImportCandidateItem } from '../schema';
import {
  buildCsvImportPreview,
  buildPastedTextImportPreview,
  commitImportCandidates,
  pickStatementCsvFile,
} from '../service';
import { ImportPreviewRow } from './components/ImportPreviewRow';
import { CsvColumnMapSheet } from './sheets/CsvColumnMapSheet';

type ImportMode = 'paste' | 'csv';

const MODE_OPTIONS: ReadonlyArray<{ value: ImportMode; label: string }> = [
  { value: 'paste', label: 'Paste text' },
  { value: 'csv', label: 'CSV file' },
];

export function ImporterScreen() {
  const theme = useAppTheme();
  useCurrencyConfig();
  const router = useRouter();

  const [mode, setMode] = useState<ImportMode>('paste');
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [accountId, setAccountId] = useState('');

  const [pastedText, setPastedText] = useState('');
  const [csvName, setCsvName] = useState<string | null>(null);
  const [csvContent, setCsvContent] = useState<string | null>(null);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvMapping, setCsvMapping] = useState<CsvColumnMapping | null>(null);

  const [candidates, setCandidates] = useState<ImportCandidateItem[]>([]);
  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const [mapSheetOpen, setMapSheetOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<ImportCandidateItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      Promise.all([getActiveAccounts(), getActiveCategories()])
        .then(([accs, cats]) => {
          setAccounts(accs);
          setCategories(cats);
          setAccountId((prev) => prev || accs[0]?.id || '');
        })
        .catch((err: unknown) => {
          setErrorMessage(recordDiagnostic('importer.load', err));
        });
    }, [])
  );

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.id === accountId) ?? null,
    [accounts, accountId]
  );

  const selectedItems = useMemo(
    () => candidates.filter((c) => c.selected),
    [candidates]
  );
  const duplicateCount = useMemo(
    () => candidates.filter((c) => c.isDuplicate).length,
    [candidates]
  );
  const selectedTotalMinor = useMemo(
    () =>
      selectedItems.reduce(
        (sum, item) => sum + (item.type === 'income' ? item.amountMinor : -item.amountMinor),
        0
      ),
    [selectedItems]
  );

  const handlePreviewPaste = async () => {
    if (!accountId || !pastedText.trim() || busy) {
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const next = await buildPastedTextImportPreview(pastedText, accountId);
      setCandidates(next);
      if (next.length === 0) {
        setStatusMessage('No amounts found in pasted lines');
      }
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('importer.previewPaste', err));
    } finally {
      setBusy(false);
    }
  };

  const handlePickCsv = async () => {
    if (!accountId || busy) {
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const picked = await pickStatementCsvFile();
      if (!picked) {
        return;
      }
      const preview = await buildCsvImportPreview(picked.content, accountId);
      setCsvName(picked.name);
      setCsvContent(picked.content);
      setCsvHeaders(preview.grid[0] ?? []);
      setCsvMapping(preview.mapping);
      setCandidates(preview.candidates);
      if (preview.candidates.length === 0) {
        setStatusMessage('No valid transaction rows matched column mapping');
      }
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('importer.pickCsv', err));
    } finally {
      setBusy(false);
    }
  };

  const handleRemapCsv = async (nextMapping: CsvColumnMapping) => {
    setCsvMapping(nextMapping);
    if (!csvContent || !accountId) {
      return;
    }
    try {
      const preview = await buildCsvImportPreview(csvContent, accountId, nextMapping);
      setCandidates(preview.candidates);
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('importer.remapCsv', err));
    }
  };

  const handleToggleRow = useCallback((key: string) => {
    setCandidates((prev) =>
      prev.map((row) => (row.key === key ? { ...row, selected: !row.selected } : row))
    );
  }, []);

  const handleCommitImport = async () => {
    if (!accountId || selectedItems.length === 0 || busy) {
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    try {
      const inserted = await commitImportCandidates(accountId, candidates);
      setCandidates([]);
      setPastedText('');
      setCsvName(null);
      setCsvContent(null);
      setStatusMessage(
        inserted === 1 ? 'Imported 1 entry' : `Imported ${inserted} entries`
      );
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('importer.commit', err));
    } finally {
      setBusy(false);
    }
  };

  const categoryOptions: PickerOption[] = useMemo(() => {
    if (!editingRow) {
      return [];
    }
    return [
      { id: '__none__', label: 'Uncategorized' },
      ...categories
        .filter((c) => c.kind === editingRow.type)
        .map((c) => ({ id: c.id, label: c.name, dotColor: c.color })),
    ];
  }, [categories, editingRow]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}>
      <ScreenHeader title="Import statement" onBack={() => router.back()} />

      <View
        style={{
          padding: theme.spacing.lg,
          gap: theme.spacing.md,
          backgroundColor: theme.colors.bg.surface,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
        }}
      >
        <SegmentedControl
          options={MODE_OPTIONS}
          value={mode}
          onChange={(next) => {
            setMode(next);
            setCandidates([]);
            setStatusMessage(null);
            setErrorMessage(null);
          }}
        />

        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => setAccountSheetOpen(true)}
          style={[
            styles.row,
            {
              minHeight: theme.touch.minTarget,
              borderBottomWidth: theme.touch.hairline,
              borderBottomColor: theme.colors.border.hairline,
            },
          ]}
        >
          <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
            Target account
          </Text>
          <View style={[styles.rowRight, { gap: theme.spacing.xs }]}>
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
              {selectedAccount?.name ?? 'Select account'}
            </Text>
            <MaterialIcons name="chevron-right" size={20} color={theme.colors.ink.muted} />
          </View>
        </Pressable>

        {mode === 'paste' ? (
          <View style={{ gap: theme.spacing.sm }}>
            <TextInput
              value={pastedText}
              onChangeText={setPastedText}
              multiline
              numberOfLines={4}
              placeholder="Paste bank or UPI SMS lines (one entry per line)"
              placeholderTextColor={theme.colors.ink.muted}
              textAlignVertical="top"
              style={[
                theme.typography.body,
                {
                  minHeight: 88,
                  maxHeight: 140,
                  padding: theme.spacing.md,
                  borderRadius: theme.radius.compact,
                  borderWidth: theme.touch.hairline,
                  borderColor: theme.colors.border.hairline,
                  backgroundColor: theme.colors.bg.subtle,
                  color: theme.colors.ink.primary,
                },
              ]}
            />
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={handlePreviewPaste}
              disabled={busy || !pastedText.trim()}
              style={[
                styles.previewBtn,
                {
                  minHeight: theme.touch.minTarget,
                  opacity: busy || !pastedText.trim() ? 0.5 : 1,
                },
              ]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                Parse & preview entries
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={{ gap: theme.spacing.xs }}>
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={handlePickCsv}
              style={[
                styles.row,
                {
                  minHeight: theme.touch.minTarget,
                  borderBottomWidth: csvHeaders.length > 0 ? theme.touch.hairline : 0,
                  borderBottomColor: theme.colors.border.hairline,
                },
              ]}
            >
              <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                CSV file
              </Text>
              <Text
                numberOfLines={1}
                style={[theme.typography.bodyMedium, { color: theme.colors.accentInk, maxWidth: 200 }]}
              >
                {csvName ?? 'Choose .csv file'}
              </Text>
            </Pressable>

            {csvHeaders.length > 0 && csvMapping ? (
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={() => setMapSheetOpen(true)}
                style={[styles.row, { minHeight: theme.touch.minTarget }]}
              >
                <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                  Columns
                </Text>
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                  Adjust mapping
                </Text>
              </Pressable>
            ) : null}
          </View>
        )}

        {errorMessage ? (
          <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
            {errorMessage}
          </Text>
        ) : statusMessage ? (
          <Text style={[theme.typography.meta, { color: theme.colors.money.income }]}>
            {statusMessage}
          </Text>
        ) : null}
      </View>

      {candidates.length > 0 ? (
        <View
          style={[
            styles.summaryBar,
            {
              paddingHorizontal: theme.spacing.lg,
              paddingVertical: theme.spacing.sm,
              borderBottomWidth: theme.touch.hairline,
              borderBottomColor: theme.colors.border.hairline,
              backgroundColor: theme.colors.bg.subtle,
            },
          ]}
        >
          <Text style={[theme.typography.meta, { color: theme.colors.ink.secondary }]}>
            {`${selectedItems.length} selected · ${duplicateCount} duplicate`}
          </Text>
          <Text
            style={[
              theme.typography.meta,
              theme.typography.amountTabular,
              { color: theme.colors.ink.primary },
            ]}
          >
            {formatMoney(selectedTotalMinor, { showSign: selectedTotalMinor > 0 })}
          </Text>
        </View>
      ) : null}

      <View style={styles.listWrap}>
        <FlashList
          data={candidates}
          keyExtractor={(item) => item.key}
          renderItem={({ item }) => (
            <ImportPreviewRow
              item={item}
              onToggleSelect={handleToggleRow}
              onPickCategory={setEditingRow}
            />
          )}
          contentContainerStyle={{ paddingBottom: 96 }}
          ListEmptyComponent={
            <View style={{ padding: theme.spacing.xl }}>
              <Text style={[theme.typography.body, { color: theme.colors.ink.muted }]}>
                Preview parses amounts, types, categories, and skips matching entries within 24 hours on the selected account.
              </Text>
            </View>
          }
        />
      </View>

      {selectedItems.length > 0 ? (
        <View
          style={[
            styles.footer,
            {
              padding: theme.spacing.lg,
              backgroundColor: theme.colors.bg.surface,
              borderTopWidth: theme.touch.hairline,
              borderTopColor: theme.colors.border.hairline,
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.rippleOnAccent }}
            onPress={handleCommitImport}
            disabled={busy}
            style={[
              styles.importBtn,
              {
                minHeight: 52,
                borderRadius: theme.radius.control,
                backgroundColor: theme.colors.accent,
                opacity: busy ? 0.65 : 1,
              },
            ]}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.onAccent }]}>
              {selectedItems.length === 1
                ? 'Import 1 entry'
                : `Import ${selectedItems.length} entries`}
            </Text>
          </Pressable>
        </View>
      ) : null}

      <PickerSheet
        visible={accountSheetOpen}
        title="Target account"
        options={accounts.map((a) => ({
          id: a.id,
          label: a.name,
          meta: a.type.toUpperCase(),
        }))}
        selectedId={accountId}
        onSelect={setAccountId}
        onClose={() => setAccountSheetOpen(false)}
      />

      <PickerSheet
        visible={editingRow !== null}
        title="Entry category"
        options={categoryOptions}
        selectedId={editingRow?.categoryId ?? '__none__'}
        onSelect={(selectedCatId) => {
          if (!editingRow) {
            return;
          }
          const resolvedId = selectedCatId === '__none__' ? null : selectedCatId;
          const cat = resolvedId ? categories.find((c) => c.id === resolvedId) ?? null : null;
          setCandidates((prev) =>
            prev.map((row) =>
              row.key === editingRow.key
                ? {
                    ...row,
                    categoryId: resolvedId,
                    categoryName: cat?.name ?? null,
                    categoryColor: cat?.color ?? null,
                    needsReview: resolvedId === null,
                  }
                : row
            )
          );
          setEditingRow(null);
        }}
        onClose={() => setEditingRow(null)}
      />

      {csvMapping ? (
        <CsvColumnMapSheet
          visible={mapSheetOpen}
          headers={csvHeaders}
          mapping={csvMapping}
          onChange={handleRemapCsv}
          onClose={() => setMapSheetOpen(false)}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewBtn: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listWrap: {
    flex: 1,
  },
  footer: {
    width: '100%',
  },
  importBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
