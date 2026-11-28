import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { FlashList } from '@shopify/flash-list';
import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  FloatingAddButton,
  ImageViewerModal,
  MonthHeaderTitle,
  PickerSheet,
  RegistryBannerSlot,
  ScreenHeader,
  UndoBanner,
  formatMonthLabel,
  useAppTheme,
  useCurrencyConfig,
} from '@/core';
import { useLedgerController } from '../hooks/useLedgerController';
import type { LedgerListRow } from '../service';
import { LedgerDayHeader } from './components/LedgerDayHeader';
import { LedgerFilterBar } from './components/LedgerFilterBar';
import { LedgerNeedsReviewStrip } from './components/LedgerNeedsReviewStrip';
import { LedgerSummaryStrip } from './components/LedgerSummaryStrip';
import { TransactionListRow } from './components/TransactionListRow';

export function LedgerScreen() {
  const theme = useAppTheme();
  useCurrencyConfig();
  const ctrl = useLedgerController();

  const handleRowPress = useCallback(
    (id: string) => ctrl.router.push(`/transaction/${id}`),
    [ctrl.router]
  );

  const renderItem = useCallback(
    ({ item }: { item: LedgerListRow }) => {
      if (item.kind === 'header') {
        return <LedgerDayHeader title={item.title} />;
      }
      return (
        <TransactionListRow
          item={item.item}
          tagNames={ctrl.tagNamesByTx.get(item.item.id)}
          splitSummary={ctrl.splitSummariesByTx.get(item.item.id)}
          onPress={handleRowPress}
          onPreviewImage={ctrl.setPreviewUri}
        />
      );
    },
    [handleRowPress, ctrl.setPreviewUri, ctrl.tagNamesByTx, ctrl.splitSummariesByTx]
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}
    >
      <ScreenHeader
        titleSlot={
          <MonthHeaderTitle
            monthMs={ctrl.monthMs}
            onPrev={ctrl.prevMonth}
            onNext={ctrl.nextMonth}
          />
        }
        rightSlot={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Search ledger"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => ctrl.router.push('/search')}
            style={styles.iconBtn}
          >
            <MaterialIcons name="search" size={22} color={theme.colors.ink.secondary} />
          </Pressable>
        }
      />

      <LedgerSummaryStrip
        summary={ctrl.monthData.summary}
        onOpenInsights={() => ctrl.router.push('/insights')}
      />

      <LedgerFilterBar
        selectedAccountName={ctrl.selectedAccountName}
        selectedCategoryName={ctrl.selectedCategoryName}
        selectedTagName={ctrl.selectedTagName}
        hasActiveFilter={ctrl.hasActiveFilter}
        onOpenPicker={ctrl.setPickerMode}
        onClear={() => ctrl.setFilter({})}
      />

      <RegistryBannerSlot slot="ledger.top" />

      <LedgerNeedsReviewStrip
        count={ctrl.monthData.needsReviewCount}
        filtered={Boolean(ctrl.filter.needsReviewOnly)}
        onToggleFilter={() =>
          ctrl.setFilter((prev) => ({ ...prev, needsReviewOnly: !prev.needsReviewOnly }))
        }
        onOpenTriage={() => ctrl.router.push('/triage')}
      />

      {ctrl.loadError ? (
        <Text
          style={[
            theme.typography.meta,
            {
              color: theme.colors.money.danger,
              paddingHorizontal: theme.spacing.lg,
              paddingVertical: theme.spacing.xs,
            },
          ]}
        >
          {ctrl.loadError}
        </Text>
      ) : null}

      <View style={styles.listContainer}>
        <FlashList
          data={ctrl.listRows}
          keyExtractor={(item) => item.key}
          getItemType={(item) => item.kind}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 96 }}
          ListEmptyComponent={
            <View style={[styles.emptyState, { padding: theme.spacing.xxl, gap: theme.spacing.md }]}>
              <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                {ctrl.hasActiveFilter
                  ? 'No matching entries'
                  : `No entries for ${formatMonthLabel(ctrl.monthMs)}`}
              </Text>
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={() =>
                  ctrl.hasActiveFilter
                    ? ctrl.setFilter({})
                    : ctrl.router.push('/capture?from=ledger')
                }
                style={[
                  styles.emptyAction,
                  { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.lg },
                ]}
              >
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                  {ctrl.hasActiveFilter ? 'Clear filters' : 'Record entry'}
                </Text>
              </Pressable>
            </View>
          }
        />
      </View>

      <FloatingAddButton onPress={() => ctrl.router.push('/capture?from=ledger')} />

      <PickerSheet
        visible={ctrl.pickerMode !== null}
        title={
          ctrl.pickerMode === 'account'
            ? 'Filter by account'
            : ctrl.pickerMode === 'category'
              ? 'Filter by category'
              : 'Filter by tag'
        }
        options={ctrl.pickerOptions}
        selectedId={
          ctrl.pickerMode === 'account'
            ? (ctrl.filter.accountId ?? '__all__')
            : ctrl.pickerMode === 'category'
              ? (ctrl.filter.categoryId ?? '__all__')
              : (ctrl.filter.tagId ?? '__all__')
        }
        onSelect={ctrl.handleSelectPicker}
        onClose={() => ctrl.setPickerMode(null)}
      />

      <ImageViewerModal uri={ctrl.previewUri} onClose={() => ctrl.setPreviewUri(null)} />
      <UndoBanner bottomOffset={88} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  iconBtn: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContainer: { flex: 1 },
  emptyState: { alignItems: 'center', justifyContent: 'center' },
  emptyAction: { alignItems: 'center', justifyContent: 'center' },
});
