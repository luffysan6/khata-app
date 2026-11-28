import type { ModuleManifest } from '@/core';
import { seedCategoriesIfEmpty } from './service';

export const categoriesModuleManifest: ModuleManifest = {
  id: 'categories',
  name: 'Categories',
  routes: [{ path: '/categories', title: 'Categories' }],
  seed: seedCategoriesIfEmpty,
  settingsSections: [
    {
      id: 'categories',
      title: 'Categories',
      subtitle: 'Add, rename, or archive categories',
      route: '/categories',
      order: 3,
    },
  ],
};
