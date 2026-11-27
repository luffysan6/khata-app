import { StyleSheet, TextStyle } from 'react-native';

export type ThemeMode = 'light' | 'dark';

export interface ColorTokens {
  bg: {
    canvas: string;
    surface: string;
    subtle: string;
  };
  border: {
    hairline: string;
    strong: string;
  };
  ink: {
    primary: string;
    secondary: string;
    muted: string;
  };
  accent: string;
  onAccent: string;
  accentInk: string;
  money: {
    income: string;
    expense: string;
    danger: string;
    warning: string;
  };
  ripple: string;
  rippleOnAccent: string;
}

/**
 * Minimal editorial light palette: warm alabaster stone canvas, pure paper rows,
 * obsidian primary ink/actions, and WCAG AA semantic money colors.
 */
export const lightColors: ColorTokens = {
  bg: {
    canvas: '#F4F4F1',
    surface: '#FFFFFF',
    subtle: '#EAEAE4',
  },
  border: {
    hairline: '#D6D6CE',
    strong: '#0C0C09',
  },
  ink: {
    primary: '#0C0C09',
    secondary: '#45453E',
    muted: '#5F5F57',
  },
  accent: '#0C0C09',
  onAccent: '#F4F4F1',
  accentInk: '#0C0C09',
  money: {
    income: '#126F31',
    expense: '#0C0C09',
    danger: '#B91C1C',
    warning: '#92400E',
  },
  ripple: 'rgba(12, 12, 9, 0.08)',
  rippleOnAccent: 'rgba(244, 244, 241, 0.18)',
};

/**
 * Minimal dark palette designed independently for calm OLED readability and WCAG AA contrast.
 */
export const darkColors: ColorTokens = {
  bg: {
    canvas: '#0C0C09',
    surface: '#161612',
    subtle: '#22221D',
  },
  border: {
    hairline: '#2E2E27',
    strong: '#F4F4F1',
  },
  ink: {
    primary: '#F4F4F1',
    secondary: '#B8B8AE',
    muted: '#8A8A80',
  },
  accent: '#F4F4F1',
  onAccent: '#0C0C09',
  accentInk: '#F4F4F1',
  money: {
    income: '#4ADE80',
    expense: '#F4F4F1',
    danger: '#F87171',
    warning: '#FBBF24',
  },
  ripple: 'rgba(244, 244, 241, 0.10)',
  rippleOnAccent: 'rgba(12, 12, 9, 0.16)',
};

/**
 * Muted category hues for 8dp dots or monochrome glyphs only (never tinted tiles).
 */
export const categoryHues = {
  amber: '#B45309',
  slate: '#475569',
  teal: '#0F766E',
  indigo: '#4338CA',
  rose: '#BE123C',
  olive: '#4D7C0F',
  plum: '#7E22CE',
  stone: '#57534E',
  emerald: '#15803D',
  cyan: '#0369A1',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  row: 0,
  compact: 6,
  control: 10,
  sheet: 16,
} as const;

export const touch = {
  minTarget: 48,
  hairline: StyleSheet.hairlineWidth,
} as const;

export const typography = {
  display: {
    fontSize: 42,
    lineHeight: 48,
    fontWeight: '700',
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  } satisfies TextStyle,
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600',
    letterSpacing: -0.3,
  } satisfies TextStyle,
  sectionTitle: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  } satisfies TextStyle,
  body: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
  } satisfies TextStyle,
  bodyMedium: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
  } satisfies TextStyle,
  keypadDigit: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  } satisfies TextStyle,
  meta: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400',
  } satisfies TextStyle,
  metaMedium: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  } satisfies TextStyle,
  amountTabular: {
    fontVariant: ['tabular-nums'],
  } satisfies TextStyle,
} as const;

export interface AppTheme {
  mode: ThemeMode;
  colors: ColorTokens;
  spacing: typeof spacing;
  radius: typeof radius;
  touch: typeof touch;
  typography: typeof typography;
}

const LIGHT_THEME: AppTheme = {
  mode: 'light',
  colors: lightColors,
  spacing,
  radius,
  touch,
  typography,
};

const DARK_THEME: AppTheme = {
  mode: 'dark',
  colors: darkColors,
  spacing,
  radius,
  touch,
  typography,
};

export function getTheme(mode: ThemeMode): AppTheme {
  return mode === 'dark' ? DARK_THEME : LIGHT_THEME;
}
