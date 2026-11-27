import type { ModuleManifest } from '@/core';

export const categoriesModuleManifest: ModuleManifest = {
  id: 'categories',
  name: 'Categories',
  routes: [{ path: '/categories', title: 'Categories' }],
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
