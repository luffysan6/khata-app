import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useCurrencyConfig } from '../currency-store';
import { formatMoney, parseMoneyInputToMinor, sumMinor } from '../money';
import { useAppTheme } from '../theme-hook';
import { BottomSheetModal } from './BottomSheetModal';
import { PickerSheet, type PickerOption } from './PickerSheet';
import { SheetHeader } from './SheetHeader';
import { minorToKeypadString } from './keypad-utils';

export interface SplitCategoryOption {
  id: string;
  name: string;
  color: string;
}

export interface SplitLineInput {
  categoryId: string | null;
  amountMinor: number;
  note: string;
}

interface EditableSplitLine {
  key: string;
  categoryId: string | null;
  amountText: string;
  note: string;
}

interface SplitEditorSheetProps {
  visible: boolean;
  totalAmountMinor: number;
  categories: readonly SplitCategoryOption[];
  initialSplits: readonly SplitLineInput[];
  defaultCategoryId: string | null;
  onApply: (lines: SplitLineInput[]) => void;
  onClearSplit: () => void;
  onClose: () => void;
}

/**
 * Pure modal bottom sheet for dividing one transaction across 2+ categories summing exactly to totalAmountMinor.
 */
export function SplitEditorSheet({
  visible,
  totalAmountMinor,
  categories,
  initialSplits,
  defaultCategoryId,
  onApply,
  onClearSplit,
  onClose,
}: SplitEditorSheetProps) {
  const theme = useAppTheme();
  const currency = useCurrencyConfig();

  const [lines, setLines] = useState<EditableSplitLine[]>([]);
  const [pickingRowKey, setPickingRowKey] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      return;
    }
    setErrorMsg(null);
    if (initialSplits.length >= 2) {
      setLines(
        initialSplits.map((s, idx) => ({
          key: `split_${idx}_${Date.now()}`,
          categoryId: s.categoryId,
          amountText: minorToKeypadString(s.amountMinor, currency.minorDecimals),
          note: s.note,
        }))
      );
      return;
    }

    const firstCat = defaultCategoryId ?? categories[0]?.id ?? null;
    const secondCat =
      categories.find((c) => c.id !== firstCat)?.id ?? categories[0]?.id ?? null;

    setLines([
      {
        key: `split_0_${Date.now()}`,
        categoryId: firstCat,
        amountText: '',
        note: '',
      },
      {
        key: `split_1_${Date.now()}`,
        categoryId: secondCat,
        amountText: '',
        note: '',
      },
    ]);
  }, [visible, initialSplits, defaultCategoryId, categories, currency.minorDecimals]);

  const categoryById = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const pickerOptions: PickerOption[] = useMemo(
    () => [
      { id: '__none__', label: 'Uncategorized' },
      ...categories.map((c) => ({ id: c.id, label: c.name })),
    ],
    [categories]
  );

  const parsedAmounts = useMemo(
    () =>
      lines.map((line) => {
        if (!line.amountText.trim()) {
          return 0;
        }
        return parseMoneyInputToMinor(line.amountText) ?? -1;
      }),
    [lines]
  );

  const hasInvalidAmount = parsedAmounts.some((a) => a < 0);
  const currentSumMinor = hasInvalidAmount
    ? 0
    : sumMinor(parsedAmounts.filter((a) => a >= 0));
  const remainingMinor = totalAmountMinor - currentSumMinor;

  const canApply =
    !hasInvalidAmount &&
    lines.length >= 2 &&
    parsedAmounts.every((a) => a > 0) &&
    remainingMinor === 0;

  const handleAddLine = () => {
    const usedIds = new Set(lines.map((l) => l.categoryId).filter(Boolean));
    const nextCat =
      categories.find((c) => !usedIds.has(c.id))?.id ?? categories[0]?.id ?? null;
    setLines((prev) => [
      ...prev,
      {
        key: `split_${prev.length}_${Date.now()}`,
        categoryId: nextCat,
        amountText:
          remainingMinor > 0 ? minorToKeypadString(remainingMinor, currency.minorDecimals) : '',
        note: '',
      },
    ]);
    setErrorMsg(null);
  };

  const handleFillRemainder = (targetKey: string) => {
    const idx = lines.findIndex((l) => l.key === targetKey);
    if (idx === -1) {
      return;
    }
    const othersSum = sumMinor(
      parsedAmounts.map((val, i) => (i === idx || val < 0 ? 0 : val))
    );
    const needed = totalAmountMinor - othersSum;
    if (needed <= 0) {
      return;
    }
    setLines((prev) =>
      prev.map((l) =>
        l.key === targetKey
          ? { ...l, amountText: minorToKeypadString(needed, currency.minorDecimals) }
          : l
      )
    );
    setErrorMsg(null);
  };

  const handleSave = () => {
    if (lines.length < 2) {
      setErrorMsg('Use at least 2 category lines');
      return;
    }
    if (hasInvalidAmount || parsedAmounts.some((a) => a <= 0)) {
      setErrorMsg('Enter an amount greater than zero on every line');
      return;
    }
    if (remainingMinor !== 0) {
      setErrorMsg('Split lines must add up to the full amount');
      return;
    }

    onApply(
      lines.map((l, idx) => ({
        categoryId: l.categoryId,
        amountMinor: parsedAmounts[idx],
        note: l.note.trim(),
      }))
    );
    onClose();
  };

  const activePickLine = lines.find((l) => l.key === pickingRowKey) ?? null;

  return (
    <>
      <BottomSheetModal visible={visible} onClose={onClose} maxHeightPercent="88%">
        <View style={styles.wrapper}>
          <SheetHeader title="Split by category" onClose={onClose} />

          <View
            style={[
              styles.summaryBar,
              {
                paddingHorizontal: theme.spacing.lg,
                paddingVertical: theme.spacing.md,
                borderBottomWidth: theme.touch.hairline,
                borderBottomColor: theme.colors.border.hairline,
                backgroundColor: theme.colors.bg.surface,
              },
            ]}
          >
            <Text style={[theme.typography.meta, theme.typography.amountTabular, { color: theme.colors.ink.secondary }]}>
              {`Total ${formatMoney(totalAmountMinor)}`}
            </Text>
            <Text
              style={[
                theme.typography.bodyMedium,
                theme.typography.amountTabular,
                {
                  color:
                    remainingMinor === 0
                      ? theme.colors.money.income
                      : remainingMinor > 0
                        ? theme.colors.money.warning
                        : theme.colors.money.danger,
                },
              ]}
            >
              {remainingMinor === 0
                ? 'Balanced'
                : remainingMinor > 0
                  ? `${formatMoney(remainingMinor)} left`
                  : `${formatMoney(Math.abs(remainingMinor))} over`}
            </Text>
          </View>

          <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
            {lines.map((line, index) => {
              const cat = line.categoryId ? categoryById.get(line.categoryId) : null;
              const currentLineMinor = parsedAmounts[index];
              const otherSum = sumMinor(
                parsedAmounts.map((val, i) => (i === index || val < 0 ? 0 : val))
              );
              const lineNeeded = totalAmountMinor - otherSum;

              return (
                <View
                  key={line.key}
                  style={{
                    paddingHorizontal: theme.spacing.lg,
                    paddingVertical: theme.spacing.md,
                    borderBottomWidth: theme.touch.hairline,
                    borderBottomColor: theme.colors.border.hairline,
                    gap: theme.spacing.sm,
                  }}
                >
                  <View style={styles.topRow}>
                    <Pressable
                      accessibilityRole="button"
                      android_ripple={{ color: theme.colors.ripple }}
                      onPress={() => setPickingRowKey(line.key)}
                      style={[
                        styles.catPickBtn,
                        { minHeight: theme.touch.minTarget, gap: theme.spacing.sm },
                      ]}
                    >
                      <View
                        style={[
                          styles.dot,
                          { backgroundColor: cat?.color ?? theme.colors.ink.muted },
                        ]}
                      />
                      <Text
                        numberOfLines={1}
                        style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary, flex: 1 }]}
                      >
                        {cat?.name ?? 'Uncategorized'}
                      </Text>
                      <MaterialIcons
                        name="keyboard-arrow-down"
                        size={20}
                        color={theme.colors.ink.muted}
                      />
                    </Pressable>

                    {lines.length > 2 ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Remove split line"
                        android_ripple={{ color: theme.colors.ripple }}
                        onPress={() =>
                          setLines((prev) => prev.filter((item) => item.key !== line.key))
                        }
                        style={[styles.iconBtn, { minHeight: theme.touch.minTarget }]}
                      >
                        <MaterialIcons name="close" size={20} color={theme.colors.ink.muted} />
                      </Pressable>
                    ) : null}
                  </View>

                  <View style={[styles.inputsRow, { gap: theme.spacing.sm }]}>
                    <TextInput
                      value={line.amountText}
                      onChangeText={(text) => {
                        setErrorMsg(null);
                        setLines((prev) =>
                          prev.map((item) =>
                            item.key === line.key ? { ...item, amountText: text } : item
                          )
                        );
                      }}
                      placeholder={`0 (${currency.symbol.trim()})`}
                      placeholderTextColor={theme.colors.ink.muted}
                      keyboardType={currency.minorDecimals === 0 ? 'number-pad' : 'decimal-pad'}
                      style={[
                        theme.typography.bodyMedium,
                        theme.typography.amountTabular,
                        styles.amountInput,
                        {
                          minHeight: theme.touch.minTarget,
                          paddingHorizontal: theme.spacing.md,
                          borderRadius: theme.radius.compact,
                          backgroundColor: theme.colors.bg.subtle,
                          color: theme.colors.ink.primary,
                          textAlign: 'right',
                        },
                      ]}
                    />

                    <TextInput
                      value={line.note}
                      onChangeText={(text) =>
                        setLines((prev) =>
                          prev.map((item) =>
                            item.key === line.key ? { ...item, note: text } : item
                          )
                        )
                      }
                      placeholder="Item note (optional)"
                      placeholderTextColor={theme.colors.ink.muted}
                      maxLength={120}
                      style={[
                        theme.typography.body,
                        styles.noteInput,
                        {
                          minHeight: theme.touch.minTarget,
                          paddingHorizontal: theme.spacing.md,
                          borderRadius: theme.radius.compact,
                          backgroundColor: theme.colors.bg.subtle,
                          color: theme.colors.ink.primary,
                        },
                      ]}
                    />

                    {lineNeeded > 0 && currentLineMinor !== lineNeeded ? (
                      <Pressable
                        accessibilityRole="button"
                        android_ripple={{ color: theme.colors.ripple }}
                        onPress={() => handleFillRemainder(line.key)}
                        style={[
                          styles.restBtn,
                          { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm },
                        ]}
                      >
                        <Text style={[theme.typography.meta, { color: theme.colors.accentInk }]}>
                          Rest
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              );
            })}

            <View style={{ paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.sm }}>
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={handleAddLine}
                style={[styles.addRowBtn, { minHeight: theme.touch.minTarget, gap: theme.spacing.sm }]}
              >
                <MaterialIcons name="add" size={20} color={theme.colors.accentInk} />
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                  Add category line
                </Text>
              </Pressable>
            </View>
          </ScrollView>

          <View
            style={{
              padding: theme.spacing.lg,
              gap: theme.spacing.sm,
              borderTopWidth: theme.touch.hairline,
              borderTopColor: theme.colors.border.hairline,
              backgroundColor: theme.colors.bg.surface,
            }}
          >
            {errorMsg ? (
              <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
                {errorMsg}
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.rippleOnAccent }}
              onPress={handleSave}
              style={[
                styles.primaryBtn,
                {
                  minHeight: 52,
                  borderRadius: theme.radius.control,
                  backgroundColor: theme.colors.accent,
                  opacity: canApply ? 1 : 0.45,
                },
              ]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.onAccent }]}>
                Apply split
              </Text>
            </Pressable>

            {initialSplits.length >= 2 ? (
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={() => {
                  onClearSplit();
                  onClose();
                }}
                style={[styles.textBtn, { minHeight: theme.touch.minTarget }]}
              >
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.money.danger }]}>
                  Remove split
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </BottomSheetModal>

      <PickerSheet
        visible={pickingRowKey !== null}
        title="Split category"
        options={pickerOptions}
        selectedId={activePickLine?.categoryId ?? '__none__'}
        onSelect={(selectedId) => {
          if (!pickingRowKey) {
            return;
          }
          const resolved = selectedId === '__none__' ? null : selectedId;
          setLines((prev) =>
            prev.map((l) => (l.key === pickingRowKey ? { ...l, categoryId: resolved } : l))
          );
          setPickingRowKey(null);
        }}
        onClose={() => setPickingRowKey(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexShrink: 1,
  },
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  list: {
    flexShrink: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  catPickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  iconBtn: {
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  amountInput: {
    width: 112,
  },
  noteInput: {
    flex: 1,
  },
  restBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  addRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  primaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
