import { addMonths } from 'date-fns';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  MonthHeaderTitle,
  ScreenHeader,
  eventBus,
  formatMoney,
  nowMs,
  recordDiagnostic,
  startOfMonthMs,
  useAppTheme,
  useCurrencyConfig,
} from '@/core';
import type { InsightsReport } from '../calculations';
import { getMonthlyInsightsReport } from '../service';
import { CategoryComparisonSection } from './components/CategoryComparisonSection';
import { InsightsBreakdownSections } from './components/InsightsBreakdownSections';

export function InsightsScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  useCurrencyConfig();

  const [monthMs, setMonthMs] = useState(() => startOfMonthMs(nowMs()));
  const [excludeReimbursable, setExcludeReimbursable] = useState(false);
  const [report, setReport] = useState<InsightsReport | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    try {
      const next = await getMonthlyInsightsReport(monthMs, excludeReimbursable);
      setReport(next);
      setErrorMessage(null);
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('insights.load', err));
    }
  }, [monthMs, excludeReimbursable]);

  useFocusEffect(
    useCallback(() => {
      void loadReport();
    }, [loadReport])
  );

  useEffect(() => {
    const refresh = () => void loadReport();
    const unsubs = [
      eventBus.on('transaction.created', refresh),
      eventBus.on('transaction.updated', refresh),
      eventBus.on('transaction.deleted', refresh),
      eventBus.on('transactions.bulkChanged', refresh),
      eventBus.on('budget.updated', refresh),
      eventBus.on('tag.updated', refresh),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadReport]);

  const netMinor = (report?.totalIncomeMinor ?? 0) - (report?.totalExpenseMinor ?? 0);

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safe, { backgroundColor: theme.colors.bg.canvas }]}
    >
      <ScreenHeader
        onBack={() => router.back()}
        titleSlot={
          <MonthHeaderTitle
            monthMs={monthMs}
            onPrev={() => setMonthMs((m) => startOfMonthMs(addMonths(new Date(m), -1).getTime()))}
            onNext={() => setMonthMs((m) => startOfMonthMs(addMonths(new Date(m), 1).getTime()))}
          />
        }
      />

      <View
        style={[
          styles.filterRow,
          {
            backgroundColor: theme.colors.bg.surface,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.sm,
          },
        ]}
      >
        <Text style={[theme.typography.body, { color: theme.colors.ink.primary }]}>
          Exclude reimbursable #tags
        </Text>
        <Switch
          value={excludeReimbursable}
          onValueChange={setExcludeReimbursable}
          trackColor={{ false: theme.colors.border.hairline, true: theme.colors.accent }}
          thumbColor={theme.colors.bg.surface}
        />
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

      <ScrollView contentContainerStyle={{ paddingBottom: theme.spacing.xxl }}>
        {report ? (
          <>
            <View
              style={[
                styles.totalsStrip,
                {
                  backgroundColor: theme.colors.bg.surface,
                  borderBottomWidth: theme.touch.hairline,
                  borderBottomColor: theme.colors.border.hairline,
                  paddingHorizontal: theme.spacing.lg,
                  paddingVertical: theme.spacing.md,
                },
              ]}
            >
              <View style={styles.totalCol}>
                <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                  Income
                </Text>
                <Text
                  style={[
                    theme.typography.bodyMedium,
                    theme.typography.amountTabular,
                    { color: theme.colors.money.income },
                  ]}
                >
                  {formatMoney(report.totalIncomeMinor)}
                </Text>
              </View>
              <View style={styles.totalCol}>
                <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                  Expenses
                </Text>
                <Text
                  style={[
                    theme.typography.bodyMedium,
                    theme.typography.amountTabular,
                    { color: theme.colors.money.expense },
                  ]}
                >
                  {formatMoney(report.totalExpenseMinor)}
                </Text>
              </View>
              <View style={styles.totalCol}>
                <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                  Net
                </Text>
                <Text
                  style={[
                    theme.typography.bodyMedium,
                    theme.typography.amountTabular,
                    {
                      color:
                        netMinor < 0 ? theme.colors.money.danger : theme.colors.money.income,
                    },
                  ]}
                >
                  {formatMoney(netMinor, { showSign: true })}
                </Text>
              </View>
            </View>

            <CategoryComparisonSection
              previousMonthLabel={report.previousMonthLabel}
              trends={report.categoryTrends}
            />
            <InsightsBreakdownSections report={report} />
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  filterRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalsStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  totalCol: {
    gap: 2,
  },
});
