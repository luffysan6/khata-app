import { memo, useEffect, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useAppTheme } from '../theme-hook';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: ReadonlyArray<SegmentOption<T>>;
  value: T;
  onChange: (value: T) => void;
}

function SegmentedControlInner<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const theme = useAppTheme();

  const [trackWidth, setTrackWidth] = useState(0);
  const pad = theme.spacing.xs;
  const gap = theme.spacing.xs;
  const count = Math.max(options.length, 1);
  const segmentWidth =
    trackWidth > 0 ? (trackWidth - pad * 2 - gap * (count - 1)) / count : 0;

  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );

  const translateX = useSharedValue(0);

  useEffect(() => {
    if (segmentWidth <= 0) {
      return;
    }
    const target = activeIndex * (segmentWidth + gap);
    translateX.value = withTiming(target, {
      duration: 180,
      easing: Easing.out(Easing.cubic),
    });
  }, [activeIndex, segmentWidth, gap, translateX]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const handleLayout = (e: LayoutChangeEvent) => {
    const nextWidth = e.nativeEvent.layout.width;
    if (nextWidth !== trackWidth) {
      setTrackWidth(nextWidth);
      const nextSegWidth = (nextWidth - pad * 2 - gap * (count - 1)) / count;
      if (nextSegWidth > 0) {
        translateX.value = activeIndex * (nextSegWidth + gap);
      }
    }
  };

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.track,
        {
          backgroundColor: theme.colors.bg.subtle,
          borderRadius: theme.radius.control,
          padding: pad,
          gap,
        },
      ]}
    >
      {segmentWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            thumbStyle,
            {
              width: segmentWidth,
              top: pad,
              bottom: pad,
              left: pad,
              borderRadius: theme.radius.compact,
              backgroundColor: theme.colors.bg.surface,
              borderWidth: theme.touch.hairline,
              borderColor: theme.colors.border.hairline,
            },
          ]}
        />
      ) : null}

      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            hitSlop={{ top: 4, bottom: 4 }}
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => onChange(option.value)}
            style={[
              styles.segment,
              {
                minHeight: 40,
                borderRadius: theme.radius.compact,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                active ? theme.typography.bodyMedium : theme.typography.body,
                { color: active ? theme.colors.ink.primary : theme.colors.ink.muted },
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export const SegmentedControl = memo(SegmentedControlInner) as typeof SegmentedControlInner;

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    width: '100%',
    position: 'relative',
  },
  thumb: {
    position: 'absolute',
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
