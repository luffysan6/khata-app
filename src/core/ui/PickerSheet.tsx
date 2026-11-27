import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../theme-hook';
import { BottomSheetModal } from './BottomSheetModal';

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
          accessibilityLabel="Close"
          hitSlop={8}
          android_ripple={{ color: theme.colors.ripple }}
          onPress={onClose}
          style={[
            styles.closeButton,
            { minWidth: theme.touch.minTarget, minHeight: theme.touch.minTarget },
          ]}
        >
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
            Close
          </Text>
        </Pressable>
      </View>

      <ScrollView style={[styles.list, { paddingBottom: theme.spacing.lg }]}>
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
                  borderBottomWidth: isLast ? 0 : theme.touch.hairline,
                  borderBottomColor: theme.colors.border.hairline,
                },
              ]}
            >
              <View style={[styles.rowLeft, { gap: theme.spacing.md }]}>
                {option.dotColor ? (
                  <View style={[styles.dot, { backgroundColor: option.dotColor }]} />
                ) : null}
                <View>
                  <Text
                    style={[
                      selected ? theme.typography.bodyMedium : theme.typography.body,
                      { color: selected ? theme.colors.accentInk : theme.colors.ink.primary },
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeButton: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  list: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
