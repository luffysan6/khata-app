import type { ModuleManifest } from '@/core';
import { learnCategoryKeywordsFromNote } from './service';

export const parserModuleManifest: ModuleManifest = {
  id: 'parser',
  name: 'Parser',
  routes: [{ path: '/rules', title: 'Keyword & intent rules' }],
  settingsSections: [
    {
      id: 'rules',
      title: 'Keyword & intent rules',
      subtitle: 'Learned categories, @aliases, and intent words',
      route: '/rules',
      order: 4,
    },
  ],
  onEvent: {
    'transaction.created': async (payload) => {
      if (payload.type === 'transfer' || !payload.categoryId || !payload.note) {
        return;
      }
      await learnCategoryKeywordsFromNote(payload.categoryId, payload.note);
    },
    'transaction.updated': async (payload) => {
      if (payload.type === 'transfer' || !payload.categoryId || !payload.note) {
        return;
      }
      await learnCategoryKeywordsFromNote(payload.categoryId, payload.note);
    },
  },
};
