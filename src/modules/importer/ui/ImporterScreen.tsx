import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PickerSheet, ScreenHeader, useAppTheme, type PickerOption } from '@/core';
import { useImporterController } from '../hooks/useImporterController';
import { ImportPreviewRow } from './components/ImportPreviewRow';
import { ImporterSourcePanel } from './components/ImporterSourcePanel';
import { CsvColumnMapSheet } from './sheets/CsvColumnMapSheet';

export function ImporterScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const ctrl = useImporterController();

  const selectedAccount = ctrl.accounts.find((a) => a.id === ctrl.accountId);
  const pickingCandidate = ctrl.candidates.find((c) => c.key === ctrl.pickingCandidateKey) ?? null;

  const accountOptions: PickerOption[] = useMemo(
    () => ctrl.accounts.map((a) => ({ id: a.id, label: a.name, meta: a.type.toUpperCase() })),
    [ctrl.accounts]
  );

  const categoryOptions: PickerOption[] = useMemo(() => {
    if (!pickingCandidate) {
      return [];
    }
    const kind = pickingCandidate.type === 'income' ? 'income' : 'expense';
    return ctrl.categories
      .filter((c) => c.kind === kind)
      .map((c) => ({ id: c.id, label: c.name, dotColor: c.color }));
  }, [ctrl.categories, pickingCandidate]);

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safe, { backgroundColor: theme.colors.bg.canvas }]}
    >
      <ScreenHeader title="Import statement" onBack={() => router.back()} />

      <FlashList
        data={ctrl.candidates}
        keyExtractor={(item) => item.key}
        ListHeaderComponent={
          <ImporterSourcePanel
            mode={ctrl.mode}
            accountName={selectedAccount?.name ?? ''}
            rawText={ctrl.rawText}
            csvName={ctrl.csvName}
            hasCsvHeaders={ctrl.csvHeaders.length > 0}
            candidateCount={ctrl.candidates.length}
            selectedCount={ctrl.selectedCount}
            duplicateCount={ctrl.duplicateCount}
            busy={ctrl.busy}
            statusMessage={ctrl.statusMessage}
            errorMessage={ctrl.errorMessage}
            onChangeMode={ctrl.setMode}
            onOpenAccountPicker={() => ctrl.setAccountPickerOpen(true)}
            onChangeRawText={ctrl.setRawText}
            onParsePaste={() => void ctrl.handleParsePaste()}
            onPickCsv={() => void ctrl.handlePickCsv()}
            onOpenColumns={() => ctrl.setColumnSheetOpen(true)}
          />
        }
        renderItem={({ item }) => (
          <ImportPreviewRow
            item={item}
            onToggleSelect={ctrl.toggleCandidateSelect}
            onPickCategory={(c) => ctrl.setPickingCandidateKey(c.key)}
          />
        )}
        contentContainerStyle={{ paddingBottom: ctrl.selectedCount > 0 ? 84 : 24 }}
      />

      {ctrl.selectedCount > 0 ? (
        <View
          style={{
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.md,
            backgroundColor: theme.colors.bg.surface,
            borderTopWidth: theme.touch.hairline,
            borderTopColor: theme.colors.border.hairline,
          }}
        >
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.rippleOnAccent }}
            disabled={ctrl.busy}
            onPress={() => void ctrl.handleCommit()}
            style={[
              styles.commitBtn,
              {
                minHeight: theme.touch.minTarget,
                borderRadius: theme.radius.control,
                backgroundColor: theme.colors.accent,
                opacity: ctrl.busy ? 0.6 : 1,
              },
            ]}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.onAccent }]}>
              {ctrl.busy ? 'Importing...' : `Import ${ctrl.selectedCount} selected`}
            </Text>
          </Pressable>
        </View>
      ) : null}

      <PickerSheet
        visible={ctrl.accountPickerOpen}
        title="Target account"
        options={accountOptions}
        selectedId={ctrl.accountId}
        onSelect={ctrl.setAccountId}
        onClose={() => ctrl.setAccountPickerOpen(false)}
      />

      <PickerSheet
        visible={pickingCandidate !== null}
        title="Category"
        options={categoryOptions}
        selectedId={pickingCandidate?.categoryId ?? null}
        onSelect={(id) => {
          if (pickingCandidate) {
            ctrl.assignCategory(pickingCandidate.key, id);
          }
          ctrl.setPickingCandidateKey(null);
        }}
        onClose={() => ctrl.setPickingCandidateKey(null)}
      />

      {ctrl.csvMapping ? (
        <CsvColumnMapSheet
          visible={ctrl.columnSheetOpen}
          headers={ctrl.csvHeaders}
          mapping={ctrl.csvMapping}
          onChange={(next) => void ctrl.handleChangeCsvMapping(next)}
          onClose={() => ctrl.setColumnSheetOpen(false)}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  commitBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
