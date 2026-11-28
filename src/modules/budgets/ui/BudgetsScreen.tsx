import { FlashList } from '@shopify/flash-list';
import { addMonths } from 'date-fns';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  FloatingAddButton,
  MonthHeaderTitle,
  ScreenHeader,
  UndoBanner,
  formatMoney,
  startOfMonthMs,
  useAppTheme,
  useCurrencyConfig,
} from '@/core';
import { useBudgetsController } from '../hooks/useBudgetsController';
import { BudgetListRow } from './components/BudgetListRow';
import { BudgetFormSheet } from './sheets/BudgetFormSheet';

export function BudgetsScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  useCurrencyConfig();
  const ctrl = useBudgetsController();

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safe, { backgroundColor: theme.colors.bg.canvas }]}
    >
      <ScreenHeader
        onBack={() => router.back()}
        titleSlot={
          <MonthHeaderTitle
            monthMs={ctrl.monthMs}
            onPrev={() =>
              ctrl.setMonthMs((m) => startOfMonthMs(addMonths(new Date(m), -1).getTime()))
            }
            onNext={() =>
              ctrl.setMonthMs((m) => startOfMonthMs(addMonths(new Date(m), 1).getTime()))
            }
          />
        }
      />

      <View
        style={[
          styles.summaryStrip,
          {
            backgroundColor: theme.colors.bg.surface,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.md,
          },
        ]}
      >
        <View style={styles.summaryCol}>
          <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>Budgeted</Text>
          <Text
            style={[
              theme.typography.bodyMedium,
              theme.typography.amountTabular,
              { color: theme.colors.ink.primary },
            ]}
          >
            {formatMoney(ctrl.overview.totalLimitMinor)}
          </Text>
        </View>
        <View style={styles.summaryCol}>
          <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>Spent</Text>
          <Text
            style={[
              theme.typography.bodyMedium,
              theme.typography.amountTabular,
              { color: theme.colors.money.expense },
            ]}
          >
            {formatMoney(ctrl.overview.totalSpentMinor)}
          </Text>
        </View>
        <View style={styles.summaryCol}>
          <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>Remaining</Text>
          <Text
            style={[
              theme.typography.bodyMedium,
              theme.typography.amountTabular,
              {
                color:
                  ctrl.overview.totalRemainingMinor < 0
                    ? theme.colors.money.danger
                    : theme.colors.money.income,
              },
            ]}
          >
            {formatMoney(ctrl.overview.totalRemainingMinor)}
          </Text>
        </View>
      </View>

      {ctrl.errorMessage ? (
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
            {ctrl.errorMessage}
          </Text>
        </View>
      ) : null}

      <FlashList
        data={ctrl.overview.items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <BudgetListRow item={item} onPress={ctrl.openEdit} />}
        ListEmptyComponent={
          <View style={{ padding: theme.spacing.xl, gap: theme.spacing.sm }}>
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
              No budgets set
            </Text>
            <Text style={[theme.typography.body, { color: theme.colors.ink.muted }]}>
              Tap + to set a monthly spending cap for an expense category.
            </Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 96 }}
      />

      <FloatingAddButton onPress={ctrl.openCreate} accessibilityLabel="Add budget" />

      <BudgetFormSheet
        visible={ctrl.sheetOpen}
        editingItem={ctrl.editingItem}
        categories={ctrl.categories}
        categoryId={ctrl.categoryId}
        amountText={ctrl.amountText}
        rollover={ctrl.rollover}
        saving={ctrl.saving}
        formError={ctrl.formError}
        onChangeCategoryId={ctrl.setCategoryId}
        onChangeAmountText={ctrl.setAmountText}
        onChangeRollover={ctrl.setRollover}
        onSave={() => void ctrl.handleSave()}
        onDelete={() => void ctrl.handleDelete()}
        onClose={() => ctrl.setSheetOpen(false)}
      />

      <UndoBanner bottomOffset={88} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  summaryStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryCol: {
    gap: 2,
  },
});
