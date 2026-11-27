import type { ModuleManifest } from '@/core';
import { hashtagParserRule } from './parser-rule';
import { attachHashtagsFromNote, tagsBackupContributors } from './service';

export const tagsModuleManifest: ModuleManifest = {
  id: 'tags',
  name: 'Tags',
  routes: [{ path: '/tags', title: 'Tags & reimbursable' }],
  settingsSections: [
    {
      id: 'tags',
      title: 'Tags & reimbursable',
      subtitle: 'Track #tags and shared expenses',
      route: '/tags',
      order: 3.5,
    },
  ],
  backupTables: tagsBackupContributors,
  parserRules: [hashtagParserRule],
  onEvent: {
    'transaction.created': async (payload) => {
      await attachHashtagsFromNote(payload.id, payload.note);
    },
    'transaction.updated': async (payload) => {
      await attachHashtagsFromNote(payload.id, payload.note);
    },
  },
};
