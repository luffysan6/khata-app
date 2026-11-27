import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../theme-hook';
import { BottomSheetModal } from './BottomSheetModal';
import { SheetHeader } from './SheetHeader';

export interface PickerOption {
  id: string;
  label: string;
  meta?: string;
  dotColor?: string;
}

interface PickerSheetProps {
  visible: boolean;
  title: string;
  options: readonly PickerOption[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onClose: () => void;
}

export function PickerSheet({
  visible,
  title,
  options,
  selectedId,
  onSelect,
  onClose,
}: PickerSheetProps) {
  const theme = useAppTheme();

  return (
    <BottomSheetModal visible={visible} onClose={onClose} maxHeightPercent="65%">
      <SheetHeader title={title} onClose={onClose} closeLabel="Close" />

      <ScrollView style={styles.list} contentContainerStyle={{ paddingBottom: theme.spacing.lg }}>
        {options.map((option, idx) => {
          const selected = option.id === selectedId;
          const isLast = idx === options.length - 1;
          return (
            <Pressable
              key={option.id}
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => {
                onSelect(option.id);
                onClose();
              }}
              style={[
                styles.row,
                {
                  minHeight: theme.touch.minTarget,
                  paddingHorizontal: theme.spacing.lg,
                  paddingVertical: theme.spacing.md,
                  backgroundColor: selected ? theme.colors.bg.subtle : theme.colors.bg.surface,
                  borderBottomWidth: isLast ? 0 : theme.touch.hairline,
                  borderBottomColor: theme.colors.border.hairline,
                },
              ]}
            >
              <View style={[styles.rowLeft, { gap: theme.spacing.md }]}>
                {option.dotColor ? (
                  <View style={[styles.dot, { backgroundColor: option.dotColor }]} />
                ) : null}
                <View style={styles.rowText}>
                  <Text
                    style={[
                      selected ? theme.typography.bodyMedium : theme.typography.body,
                      { color: theme.colors.ink.primary },
                    ]}
                  >
                    {option.label}
                  </Text>
                  {option.meta ? (
                    <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                      {option.meta}
                    </Text>
                  ) : null}
                </View>
              </View>

              {selected ? (
                <MaterialIcons name="check" size={20} color={theme.colors.accentInk} />
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  list: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 12,
  },
  rowText: {
    flex: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
