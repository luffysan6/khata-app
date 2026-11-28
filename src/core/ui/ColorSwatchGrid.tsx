import { Pressable, StyleSheet, View } from 'react-native';

import { useAppTheme } from '../theme-hook';

interface ColorSwatchGridProps {
  colors: readonly string[];
  selectedColor: string;
  onSelect: (hex: string) => void;
}

export function ColorSwatchGrid({ colors, selectedColor, onSelect }: ColorSwatchGridProps) {
  const theme = useAppTheme();

  return (
    <View style={[styles.paletteRow, { gap: theme.spacing.sm }]}>
      {colors.map((hex) => {
        const selected = hex === selectedColor;
        return (
          <Pressable
            key={hex}
            accessibilityRole="button"
            accessibilityLabel={`Select color ${hex}`}
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => onSelect(hex)}
            style={[
              styles.swatch,
              {
                borderRadius: theme.radius.compact,
                borderWidth: selected ? 1.5 : theme.touch.hairline,
                borderColor: selected ? theme.colors.border.strong : theme.colors.border.hairline,
                backgroundColor: selected ? theme.colors.bg.subtle : theme.colors.bg.surface,
              },
            ]}
          >
            <View style={[styles.swatchDot, { backgroundColor: hex }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  paletteRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  swatch: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
});
