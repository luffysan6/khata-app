import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { addMonths, subMonths } from 'date-fns';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ScreenHeader,
  formatMoney,
  formatMonthLabel,
  nowMs,
  recordDiagnostic,
  useAppTheme,
  useCurrencyConfig,
} from '@/core';
import type { InsightsReport } from '../calculations';
import { getMonthlyInsightsReport } from '../service';

export function InsightsScreen() {
  const theme = useAppTheme();
  useCurrencyConfig();
  const router = useRouter();

  const [monthMs, setMonthMs] = useState<number>(() => nowMs());
  const [excludeReimbursable, setExcludeReimbursable] = useState(false);
  const [report, setReport] = useState<InsightsReport | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    try {
      setErrorMessage(null);
      const next = await getMonthlyInsightsReport(monthMs, excludeReimbursable);
      setReport(next);
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('insights.load', err));
    }
  }, [monthMs, excludeReimbursable]);

  useFocusEffect(
    useCallback(() => {
      loadReport();
    }, [loadReport])
  );

  const maxCategoryMinor = report
    ? Math.max(1, ...report.categoryTrends.map((c) => c.currentMinor))
    : 1;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}>
      <ScreenHeader title="Spending insights" onBack={() => router.back()} />

      <View
        style={[
          styles.monthRow,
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
          accessibilityLabel="Previous month"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => setMonthMs((prev) => subMonths(prev, 1).getTime())}
          style={styles.iconBtn}
        >
          <MaterialIcons name="chevron-left" size={24} color={theme.colors.ink.secondary} />
        </Pressable>

        <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
          {formatMonthLabel(monthMs)}
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next month"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => setMonthMs((prev) => addMonths(prev, 1).getTime())}
          style={styles.iconBtn}
        >
          <MaterialIcons name="chevron-right" size={24} color={theme.colors.ink.secondary} />
        </Pressable>
      </View>

      <View
        style={[
          styles.toggleRow,
          {
            minHeight: theme.touch.minTarget,
            paddingHorizontal: theme.spacing.lg,
            backgroundColor: theme.colors.bg.surface,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
          },
        ]}
      >
        <Text style={[theme.typography.meta, { color: theme.colors.ink.secondary }]}>
          Exclude reimbursable #tags
        </Text>
        <Switch
          value={excludeReimbursable}
          onValueChange={setExcludeReimbursable}
          trackColor={{ false: theme.colors.bg.subtle, true: theme.colors.accent }}
          thumbColor={theme.colors.bg.surface}
        />
      </View>

      {errorMessage ? (
        <Text
          style={[
            theme.typography.meta,
            { color: theme.colors.money.danger, paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.xs },
          ]}
        >
          {errorMessage}
        </Text>
      ) : null}

      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        {report ? (
          <>
            <View
              style={{
                paddingHorizontal: theme.spacing.lg,
                paddingTop: theme.spacing.xl,
                paddingBottom: theme.spacing.sm,
                borderBottomWidth: theme.touch.hairline,
                borderBottomColor: theme.colors.border.hairline,
              }}
            >
              <Text style={[theme.typography.sectionTitle, { color: theme.colors.ink.muted }]}>
                {`Category spend vs ${report.previousMonthLabel}`}
              </Text>
            </View>

            <View style={{ backgroundColor: theme.colors.bg.surface }}>
              {report.categoryTrends.length === 0 ? (
                <Text
                  style={[
                    theme.typography.body,
                    { color: theme.colors.ink.muted, padding: theme.spacing.lg },
                  ]}
                >
                  No expense data for this month
                </Text>
              ) : (
                report.categoryTrends.map((item) => {
                  const pctWidth = Math.min(100, Math.round((item.currentMinor / maxCategoryMinor) * 100));
                  const deltaLabel =
                    item.deltaPct !== null
                      ? `${item.deltaPct > 0 ? '+' : ''}${item.deltaPct}% vs ${report.previousMonthLabel}`
                      : item.previousMinor === 0 && item.currentMinor > 0
                        ? `New in ${formatMonthLabel(monthMs).split(' ')[0]}`
                        : `0 this month (${formatMoney(item.previousMinor)} in ${report.previousMonthLabel})`;

                  return (
                    <View
                      key={item.categoryId ?? 'uncategorized'}
                      style={{
                        paddingHorizontal: theme.spacing.lg,
                        paddingVertical: theme.spacing.md,
                        borderBottomWidth: theme.touch.hairline,
                        borderBottomColor: theme.colors.border.hairline,
                        gap: theme.spacing.xs,
                      }}
                    >
                      <View style={styles.between}>
                        <View style={[styles.rowLeft, { gap: theme.spacing.sm }]}>
                          <View
                            style={[
                              styles.dot,
                              { backgroundColor: item.categoryColor ?? theme.colors.ink.muted },
                            ]}
                          />
                          <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                            {item.categoryName}
                          </Text>
                        </View>
                        <Text
                          style={[
                            theme.typography.bodyMedium,
                            theme.typography.amountTabular,
                            { color: theme.colors.ink.primary },
                          ]}
                        >
                          {formatMoney(item.currentMinor)}
                        </Text>
                      </View>
                      <View style={[styles.track, { backgroundColor: theme.colors.bg.subtle }]}>
                        <View
                          style={[
                            styles.fill,
                            {
                              width: `${pctWidth}%`,
                              backgroundColor: item.categoryColor ?? theme.colors.accent,
                            },
                          ]}
                        />
                      </View>
                      <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                        {deltaLabel}
                      </Text>
                    </View>
                  );
                })
              )}
            </View>

            {report.budgetPace.length > 0 ? (
              <>
                <View
                  style={{
                    paddingHorizontal: theme.spacing.lg,
                    paddingTop: theme.spacing.xl,
                    paddingBottom: theme.spacing.sm,
                    borderBottomWidth: theme.touch.hairline,
                    borderBottomColor: theme.colors.border.hairline,
                  }}
                >
                  <Text style={[theme.typography.sectionTitle, { color: theme.colors.ink.muted }]}>
                    Budget daily pace
                  </Text>
                </View>
                <View style={{ backgroundColor: theme.colors.bg.surface }}>
                  {report.budgetPace.map((b) => (
                    <View
                      key={b.categoryId}
                      style={[
                        styles.between,
                        {
                          minHeight: theme.touch.minTarget,
                          paddingHorizontal: theme.spacing.lg,
                          borderBottomWidth: theme.touch.hairline,
                          borderBottomColor: theme.colors.border.hairline,
                        },
                      ]}
                    >
                      <View style={[styles.rowLeft, { gap: theme.spacing.sm }]}>
                        <View style={[styles.dot, { backgroundColor: b.categoryColor }]} />
                        <Text style={[theme.typography.body, { color: theme.colors.ink.primary }]}>
                          {b.categoryName}
                        </Text>
                      </View>
                      <Text
                        style={[
                          theme.typography.meta,
                          theme.typography.amountTabular,
                          {
                            color: b.overBudget ? theme.colors.money.danger : theme.colors.ink.secondary,
                          },
                        ]}
                      >
                        {b.overBudget
                          ? `Over by ${formatMoney(Math.abs(b.remainingMinor))}`
                          : b.safeDailyMinor !== null
                            ? `${formatMoney(b.safeDailyMinor)}/day · ${b.daysLeft}d left`
                            : 'Limit reached'}
                      </Text>
                    </View>
                  ))}
                </View>
              </>
            ) : null}

            <View
              style={{
                paddingHorizontal: theme.spacing.lg,
                paddingTop: theme.spacing.xl,
                paddingBottom: theme.spacing.sm,
                borderBottomWidth: theme.touch.hairline,
                borderBottomColor: theme.colors.border.hairline,
              }}
            >
              <Text style={[theme.typography.sectionTitle, { color: theme.colors.ink.muted }]}>
                Recurring vs discretionary
              </Text>
            </View>
            <View style={{ backgroundColor: theme.colors.bg.surface }}>
              {[
                {
                  label: `Recurring (${report.recurringSplit.recurringPct}%)`,
                  amount: report.recurringSplit.recurringMinor,
                },
                {
                  label: `Discretionary (${100 - report.recurringSplit.recurringPct}%)`,
                  amount: report.recurringSplit.discretionaryMinor,
                },
              ].map((row) => (
                <View
                  key={row.label}
                  style={[
                    styles.between,
                    {
                      minHeight: theme.touch.minTarget,
                      paddingHorizontal: theme.spacing.lg,
                      borderBottomWidth: theme.touch.hairline,
                      borderBottomColor: theme.colors.border.hairline,
                    },
                  ]}
                >
                  <Text style={[theme.typography.body, { color: theme.colors.ink.primary }]}>
                    {row.label}
                  </Text>
                  <Text
                    style={[
                      theme.typography.bodyMedium,
                      theme.typography.amountTabular,
                      { color: theme.colors.ink.primary },
                    ]}
                  >
                    {formatMoney(row.amount)}
                  </Text>
                </View>
              ))}
            </View>

            {report.topNotes.length > 0 ? (
              <>
                <View
                  style={{
                    paddingHorizontal: theme.spacing.lg,
                    paddingTop: theme.spacing.xl,
                    paddingBottom: theme.spacing.sm,
                    borderBottomWidth: theme.touch.hairline,
                    borderBottomColor: theme.colors.border.hairline,
                  }}
                >
                  <Text style={[theme.typography.sectionTitle, { color: theme.colors.ink.muted }]}>
                    Top notes this month
                  </Text>
                </View>
                <View style={{ backgroundColor: theme.colors.bg.surface }}>
                  {report.topNotes.map((n) => (
                    <View
                      key={n.note}
                      style={[
                        styles.between,
                        {
                          minHeight: theme.touch.minTarget,
                          paddingHorizontal: theme.spacing.lg,
                          borderBottomWidth: theme.touch.hairline,
                          borderBottomColor: theme.colors.border.hairline,
                        },
                      ]}
                    >
                      <Text
                        numberOfLines={1}
                        style={[theme.typography.body, { color: theme.colors.ink.primary, flex: 1, paddingRight: 12 }]}
                      >
                        {`${n.note} · ${n.count}x`}
                      </Text>
                      <Text
                        style={[
                          theme.typography.bodyMedium,
                          theme.typography.amountTabular,
                          { color: theme.colors.ink.primary },
                        ]}
                      >
                        {formatMoney(n.totalMinor)}
                      </Text>
                    </View>
                  ))}
                </View>
              </>
            ) : null}

            <View
              style={{
                paddingHorizontal: theme.spacing.lg,
                paddingTop: theme.spacing.xl,
                paddingBottom: theme.spacing.sm,
                borderBottomWidth: theme.touch.hairline,
                borderBottomColor: theme.colors.border.hairline,
              }}
            >
              <Text style={[theme.typography.sectionTitle, { color: theme.colors.ink.muted }]}>
                6-month cashflow
              </Text>
            </View>
            <View style={{ backgroundColor: theme.colors.bg.surface }}>
              {report.cashflow.map((pt) => (
                <View
                  key={pt.monthMs}
                  style={[
                    styles.cashRow,
                    {
                      minHeight: theme.touch.minTarget,
                      paddingHorizontal: theme.spacing.lg,
                      borderBottomWidth: theme.touch.hairline,
                      borderBottomColor: theme.colors.border.hairline,
                    },
                  ]}
                >
                  <Text style={[theme.typography.body, styles.cashMonth, { color: theme.colors.ink.primary }]}>
                    {pt.label}
                  </Text>
                  <Text
                    style={[
                      theme.typography.meta,
                      theme.typography.amountTabular,
                      styles.cashCol,
                      { color: theme.colors.money.income },
                    ]}
                  >
                    {formatMoney(pt.incomeMinor)}
                  </Text>
                  <Text
                    style={[
                      theme.typography.meta,
                      theme.typography.amountTabular,
                      styles.cashCol,
                      { color: theme.colors.ink.secondary },
                    ]}
                  >
                    {formatMoney(pt.expenseMinor)}
                  </Text>
                  <Text
                    style={[
                      theme.typography.bodyMedium,
                      theme.typography.amountTabular,
                      styles.cashCol,
                      {
                        color:
                          pt.netMinor < 0
                            ? theme.colors.money.danger
                            : pt.netMinor > 0
                              ? theme.colors.money.income
                              : theme.colors.ink.primary,
                      },
                    ]}
                  >
                    {formatMoney(pt.netMinor, { showSign: pt.netMinor > 0 })}
                  </Text>
                </View>
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 48, gap: 8 },
  iconBtn: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowLeft: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  track: { width: '100%', height: 4, overflow: 'hidden' },
  fill: { height: '100%' },
  cashRow: { flexDirection: 'row', alignItems: 'center' },
  cashMonth: { width: 64 },
  cashCol: { flex: 1, textAlign: 'right' },
});
