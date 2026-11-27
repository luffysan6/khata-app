import { addDays, format, isSameDay, startOfMonth, subDays } from 'date-fns';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../theme-hook';
import { BottomSheetModal } from './BottomSheetModal';

interface DatePickerSheetProps {
  visible: boolean;
  valueMs: number;
  onSelect: (nextMs: number) => void;
  onClose: () => void;
}

const DAY_COUNT = 7;

export function DatePickerSheet({ visible, valueMs, onSelect, onClose }: DatePickerSheetProps) {
  const theme = useAppTheme();

  const [cursorMonth, setCursorMonth] = useState<Date>(() => startOfMonth(new Date(valueMs)));
  const selectedDate = new Date(valueMs);
  const now = new Date();

  const applyDatePreservingTime = (targetDay: Date) => {
    const next = new Date(targetDay);
    next.setHours(selectedDate.getHours(), selectedDate.getMinutes(), selectedDate.getSeconds(), 0);
    onSelect(next.getTime());
    onClose();
  };

  const monthStart = startOfMonth(cursorMonth);
  const startWeekday = monthStart.getDay();
  const daysInMonth = new Date(
    monthStart.getFullYear(),
    monthStart.getMonth() + 1,
    0
  ).getDate();

  const cells: Array<Date | null> = [];
  for (let i = 0; i < startWeekday; i += 1) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(new Date(monthStart.getFullYear(), monthStart.getMonth(), d));
  }
  while (cells.length % DAY_COUNT !== 0) {
    cells.push(null);
  }

  const weeks: Array<Array<Date | null>> = [];
  for (let i = 0; i < cells.length; i += DAY_COUNT) {
    weeks.push(cells.slice(i, i + DAY_COUNT));
  }

  return (
    <BottomSheetModal visible={visible} onClose={onClose} maxHeightPercent="80%">
      <View style={[styles.body, { padding: theme.spacing.lg, gap: theme.spacing.md }]}>
        <View style={styles.header}>
          <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
            Date
          </Text>
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={onClose}
            style={[
              styles.headerAction,
              { minHeight: theme.touch.minTarget, minWidth: theme.touch.minTarget },
            ]}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
              Close
            </Text>
          </Pressable>
        </View>

        <View style={[styles.quickRow, { gap: theme.spacing.sm }]}>
          {[
            { label: 'Now', action: () => { onSelect(Date.now()); onClose(); } },
            { label: 'Today', action: () => applyDatePreservingTime(now) },
            { label: 'Yesterday', action: () => applyDatePreservingTime(subDays(now, 1)) },
          ].map((item) => (
            <Pressable
              key={item.label}
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={item.action}
              style={[
                styles.quickChip,
                {
                  minHeight: theme.touch.minTarget,
                  paddingHorizontal: theme.spacing.md,
                  borderRadius: theme.radius.compact,
                  backgroundColor: theme.colors.bg.subtle,
                },
              ]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.monthNav}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() =>
              setCursorMonth(new Date(monthStart.getFullYear(), monthStart.getMonth() - 1, 1))
            }
            style={[
              styles.navBtn,
              { minWidth: theme.touch.minTarget, minHeight: theme.touch.minTarget },
            ]}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.secondary }]}>
              Prev
            </Text>
          </Pressable>
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
            {format(monthStart, 'MMMM yyyy')}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next month"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => setCursorMonth(addDays(monthStart, daysInMonth))}
            style={[
              styles.navBtn,
              { minWidth: theme.touch.minTarget, minHeight: theme.touch.minTarget },
            ]}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.secondary }]}>
              Next
            </Text>
          </Pressable>
        </View>

        <View style={styles.weekHeader}>
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, idx) => (
            <Text
              key={idx}
              style={[
                theme.typography.meta,
                styles.weekdayCell,
                { color: theme.colors.ink.muted },
              ]}
            >
              {d}
            </Text>
          ))}
        </View>

        {weeks.map((week, wIdx) => (
          <View key={wIdx} style={styles.weekRow}>
            {week.map((day, dIdx) => {
              if (!day) {
                return <View key={dIdx} style={styles.dayCell} />;
              }
              const isSelected = isSameDay(day, selectedDate);
              return (
                <Pressable
                  key={day.getTime()}
                  accessibilityRole="button"
                  android_ripple={{ color: theme.colors.ripple }}
                  onPress={() => applyDatePreservingTime(day)}
                  style={[
                    styles.dayCell,
                    {
                      minHeight: theme.touch.minTarget,
                      borderRadius: theme.radius.compact,
                      backgroundColor: isSelected ? theme.colors.accent : 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.body,
                      theme.typography.amountTabular,
                      {
                        color: isSelected
                          ? theme.colors.onAccent
                          : theme.colors.ink.primary,
                        fontWeight: isSelected ? '600' : '400',
                      },
                    ]}
                  >
                    {day.getDate()}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  body: {
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerAction: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quickChip: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekHeader: {
    flexDirection: 'row',
  },
  weekdayCell: {
    flex: 1,
    textAlign: 'center',
  },
  weekRow: {
    flexDirection: 'row',
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
