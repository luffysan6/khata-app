import type { ParserRule } from '@/modules/parser';

const HASHTAG_RE = /(?:^|\s)#([a-zA-Z][a-zA-Z0-9_-]{0,31})(?=\s|$|[.,!?;:])/g;

/**
 * Normalizes a raw tag name into lowercase kebab/alphanumeric form without leading '#'.
 */
export function normalizeTagName(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

/**
 * Deterministically extracts unique #hashtags from a note without stripping them from user text.
 */
export function extractHashtagsFromText(text: string): string[] {
  if (!text || !text.includes('#')) {
    return [];
  }

  const found = new Set<string>();
  const matches = text.matchAll(HASHTAG_RE);
  for (const m of matches) {
    const clean = normalizeTagName(m[1] ?? '');
    if (clean) {
      found.add(clean);
      if (found.size >= 5) {
        break;
      }
    }
  }
  return Array.from(found);
}

/**
 * Pluggable parser rule extracting #tags into ParseDraft while preserving the user's original note text.
 */
export const hashtagParserRule: ParserRule = {
  id: 'hashtag',
  apply(draft) {
    const tags = extractHashtagsFromText(draft.workingText);
    if (tags.length === 0) {
      return draft;
    }
    return {
      ...draft,
      tags,
    };
  },
};
