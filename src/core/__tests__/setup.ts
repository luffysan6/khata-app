import { vi } from 'vitest';

vi.mock('expo-sqlite', async () => await import('./mocks/expo-sqlite'));
vi.mock('expo-file-system', async () => await import('./mocks/expo-file-system'));
vi.mock('expo-haptics', async () => await import('./mocks/expo-haptics'));
vi.mock('expo-image-picker', async () => await import('./mocks/expo-image-picker'));
vi.mock('expo-document-picker', async () => await import('./mocks/expo-document-picker'));
vi.mock('expo-sharing', async () => await import('./mocks/expo-sharing'));
vi.mock('expo-notifications', async () => await import('./mocks/expo-notifications'));
vi.mock('react-native', async () => await import('./mocks/react-native'));
vi.mock('@expo/vector-icons/MaterialIcons', async () => await import('./mocks/vector-icons'));

vi.mock('expo-router', () => ({
  useRouter: () => ({ push: () => undefined, replace: () => undefined, back: () => undefined }),
  useFocusEffect: () => undefined,
  useLocalSearchParams: () => ({}),
  Stack: () => null,
  Tabs: Object.assign(() => null, { Screen: () => null }),
}));

vi.mock('expo-image', () => ({ Image: () => null }));
vi.mock('expo-local-authentication', () => ({
  hasHardwareAsync: async () => false,
  isEnrolledAsync: async () => false,
  authenticateAsync: async () => ({ success: false }),
}));
vi.mock('expo-quick-actions', () => ({ setItems: async () => undefined }));
vi.mock('expo-quick-actions/hooks', () => ({ useQuickActionCallback: () => undefined }));
vi.mock('react-native-safe-area-context', () => ({
  SafeAreaView: () => null,
  SafeAreaProvider: () => null,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
vi.mock('react-native-reanimated', () => ({
  default: { View: () => null },
  FadeIn: { duration: () => ({}) },
  LinearTransition: { duration: () => ({}) },
}));
vi.mock('@shopify/flash-list', () => ({ FlashList: () => null }));
