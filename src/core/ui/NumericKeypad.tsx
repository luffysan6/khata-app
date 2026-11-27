import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useCurrencyConfig } from '../currency-store';
import { useAppTheme } from '../theme-hook';
import type { KeypadKey } from './keypad-utils';

interface NumericKeypadProps {
  onKeyPress: (key: KeypadKey) => void;
  onLongBackspace?: () => void;
  allowDecimal?: boolean;
}

const KEY_ROWS: ReadonlyArray<ReadonlyArray<KeypadKey>> = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', 'backspace'],
];

export const NumericKeypad = memo(function NumericKeypad({
  onKeyPress,
  onLongBackspace,
  allowDecimal,
}: NumericKeypadProps) {
  const theme = useAppTheme();
  const currency = useCurrencyConfig();
  const decimalEnabled = allowDecimal ?? currency.minorDecimals > 0;

  return (
    <View style={[styles.grid, { gap: theme.spacing.xs }]}>
      {KEY_ROWS.map((row, rowIdx) => (
        <View key={rowIdx} style={[styles.row, { gap: theme.spacing.xs }]}>
          {row.map((key) => {
            const isBackspace = key === 'backspace';
            const isDecimalDisabled = key === '.' && !decimalEnabled;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={isBackspace ? 'Backspace' : key === '.' ? 'Decimal point' : key}
                disabled={isDecimalDisabled}
                android_ripple={isDecimalDisabled ? undefined : { color: theme.colors.ripple }}
                onPress={() => onKeyPress(key)}
                onLongPress={isBackspace ? onLongBackspace : undefined}
                style={({ pressed }) => [
                  styles.key,
                  {
                    minHeight: 52,
                    borderRadius: theme.radius.compact,
                    borderWidth: theme.touch.hairline,
                    borderColor: theme.colors.border.hairline,
                    backgroundColor: pressed ? theme.colors.bg.subtle : theme.colors.bg.surface,
                    opacity: isDecimalDisabled ? 0.35 : 1,
                  },
                ]}
              >
                {isBackspace ? (
                  <MaterialIcons
                    name="backspace"
                    size={22}
                    color={theme.colors.ink.secondary}
                  />
                ) : (
                  <Text
                    style={[
                      theme.typography.keypadDigit,
                      { color: theme.colors.ink.primary },
                    ]}
                  >
                    {key}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  grid: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    width: '100%',
  },
  key: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
