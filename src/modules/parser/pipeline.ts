import { moduleRegistry } from '@/core/registry';
import { CORE_PARSER_PIPELINE } from './rules';
import type { ParseContext, ParseDraft, ParseResult, ParserRule } from './types';

const extraRules: ParserRule[] = [];

function mergeExtraRules(
  registryRules: readonly ParserRule[],
  imperativeRules: readonly ParserRule[]
): ParserRule[] {
  if (registryRules.length === 0) {
    return [...imperativeRules];
  }
  if (imperativeRules.length === 0) {
    return [...registryRules];
  }
  const byId = new Map<string, ParserRule>();
  for (const rule of registryRules) {
    byId.set(rule.id, rule);
  }
  for (const rule of imperativeRules) {
    byId.set(rule.id, rule);
  }
  return Array.from(byId.values());
}

/**
 * Allows other modules to contribute additional deterministic parser rules into the pipeline.
 */
export function registerParserRule(rule: ParserRule): () => void {
  extraRules.push(rule);
  return () => {
    const idx = extraRules.indexOf(rule);
    if (idx !== -1) {
      extraRules.splice(idx, 1);
    }
  };
}

/**
 * Runs the deterministic rule pipeline over raw quick-entry text.
 */
export function runParserPipeline(
  context: ParseContext,
  customRules?: readonly ParserRule[]
): ParseResult {
  const initial: ParseDraft = {
    workingText: context.rawText.trim(),
    amountMinor: null,
    explicitSignType: null,
    intentType: null,
    intentConflict: false,
    accountId: null,
    accountName: null,
    categoryId: null,
    categoryName: null,
    resolvedType: null,
    needsReview: false,
  };

  const contributedRules = customRules
    ? []
    : mergeExtraRules(
        moduleRegistry.getParserRuleContributors() as unknown as ParserRule[],
        extraRules
      );
  const rules = customRules ?? [
    ...CORE_PARSER_PIPELINE.slice(0, -1),
    ...contributedRules,
    CORE_PARSER_PIPELINE[CORE_PARSER_PIPELINE.length - 1],
  ];

  let draft = initial;
  for (const rule of rules) {
    draft = rule.apply(draft, context);
  }

  const finalType: 'expense' | 'income' =
    draft.resolvedType === 'income' ? 'income' : 'expense';

  return {
    amountMinor: draft.amountMinor,
    type: finalType,
    accountId: draft.accountId,
    accountName: draft.accountName,
    categoryId: draft.categoryId,
    categoryName: draft.categoryName,
    note: draft.workingText,
    needsReview: draft.needsReview,
    ...(draft.tags && draft.tags.length > 0 ? { tags: draft.tags } : {}),
  };
}
