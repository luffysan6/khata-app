import { useColorScheme } from 'react-native';

import { getTheme, type AppTheme, type ThemeMode } from './theme';
import { useThemePreferenceStore } from './theme-store';

export function useResolvedThemeMode(): ThemeMode {
  const systemScheme = useColorScheme();
  const preference = useThemePreferenceStore((s) => s.preference);

  if (preference === 'light' || preference === 'dark') {
    return preference;
  }
  return systemScheme === 'dark' ? 'dark' : 'light';
}

export function useAppTheme(): AppTheme {
  const mode = useResolvedThemeMode();
  return getTheme(mode);
}
