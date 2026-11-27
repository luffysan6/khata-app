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
}

export const lightColors: ColorTokens = {
  bg: {
    canvas: '#F8F9FA',
    surface: '#FFFFFF',
    subtle: '#ECEFF2',
  },
  border: {
    hairline: '#DCE1E7',
  },
  ink: {
    primary: '#111418',
    secondary: '#495057',
    muted: '#646D78',
  },
  accent: '#0B57D0',
  onAccent: '#FFFFFF',
  accentInk: '#0B57D0',
  money: {
    income: '#137333',
    expense: '#111418',
    danger: '#B3261E',
    warning: '#9A5B00',
  },
  ripple: 'rgba(17, 20, 24, 0.08)',
};

export const darkColors: ColorTokens = {
  bg: {
    canvas: '#0E1012',
    surface: '#16191D',
    subtle: '#21252B',
  },
  border: {
    hairline: '#2A2F37',
  },
  ink: {
    primary: '#F1F3F5',
    secondary: '#B4BCC4',
    muted: '#868E96',
  },
  accent: '#2563EB',
  onAccent: '#FFFFFF',
  accentInk: '#6EA8FE',
  money: {
    income: '#4ADE80',
    expense: '#F1F3F5',
    danger: '#F28B82',
    warning: '#FBBF24',
  },
  ripple: 'rgba(241, 243, 245, 0.10)',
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
    fontSize: 40,
    lineHeight: 48,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  } satisfies TextStyle,
  title: {
    fontSize: 20,
    lineHeight: 28,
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
    fontWeight: '500',
  } satisfies TextStyle,
  meta: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400',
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
