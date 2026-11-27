export { tagsModuleManifest } from './manifest';
export {
  extractHashtagsFromText,
  hashtagParserRule,
  normalizeTagName,
} from './parser-rule';
export {
  backupTagRowSchema,
  backupTransactionTagRowSchema,
  tags,
  transactionTags,
  upsertTagInputSchema,
  type TagBadgeItem,
  type TagRow,
  type TagSummaryItem,
  type TransactionTagRow,
  type UpsertTagInput,
} from './schema';
export {
  attachHashtagsFromNote,
  createTag,
  deleteTag,
  getActiveTags,
  getTagSummaries,
  getTagsForTransaction,
  getTagsMapForTransactions,
  restoreTag,
  setTagArchived,
  setTagsForTransaction,
  tagsBackupContributors,
  updateTag,
} from './service';
export { TagsScreen } from './ui/TagsScreen';
