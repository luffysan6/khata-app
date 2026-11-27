import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  plugins: [
    {
      name: 'mock-sql-import',
      transform(_code, id) {
        if (id.endsWith('.sql')) {
          return 'export default "";';
        }
      },
    },
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    setupFiles: ['src/core/__tests__/setup.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      'react-native': path.resolve(import.meta.dirname, 'src/core/__tests__/mocks/react-native.ts'),
      'expo-sqlite': path.resolve(import.meta.dirname, 'src/core/__tests__/mocks/expo-sqlite.ts'),
      'expo-haptics': path.resolve(import.meta.dirname, 'src/core/__tests__/mocks/expo-haptics.ts'),
      '@expo/vector-icons/MaterialIcons': path.resolve(
        import.meta.dirname,
        'src/core/__tests__/mocks/vector-icons.ts'
      ),
    },
  },
});
