import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    {
      name: 'load-drizzle-sql',
      transform(_code, id) {
        if (id.endsWith('.sql')) {
          const sqlText = fs.readFileSync(id, 'utf8');
          return `export default ${JSON.stringify(sqlText)};`;
        }
      },
    },
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    setupFiles: ['src/core/__tests__/setup.ts'],
    server: {
      deps: {
        inline: ['drizzle-orm'],
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      'react-native': path.resolve(import.meta.dirname, 'src/core/__tests__/mocks/react-native.ts'),
      'expo-sqlite': path.resolve(import.meta.dirname, 'src/core/__tests__/mocks/expo-sqlite.ts'),
      'expo-haptics': path.resolve(import.meta.dirname, 'src/core/__tests__/mocks/expo-haptics.ts'),
      'expo-file-system': path.resolve(
        import.meta.dirname,
        'src/core/__tests__/mocks/expo-file-system.ts'
      ),
      'expo-image-picker': path.resolve(
        import.meta.dirname,
        'src/core/__tests__/mocks/expo-image-picker.ts'
      ),
      'expo-document-picker': path.resolve(
        import.meta.dirname,
        'src/core/__tests__/mocks/expo-document-picker.ts'
      ),
      'expo-sharing': path.resolve(import.meta.dirname, 'src/core/__tests__/mocks/expo-sharing.ts'),
      'expo-notifications': path.resolve(
        import.meta.dirname,
        'src/core/__tests__/mocks/expo-notifications.ts'
      ),
      '@expo/vector-icons/MaterialIcons': path.resolve(
        import.meta.dirname,
        'src/core/__tests__/mocks/vector-icons.ts'
      ),
    },
  },
});
