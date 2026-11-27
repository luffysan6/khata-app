import { createId, initializeDatabase, nowMs, type RecurringRuleRow } from '@/core';
import { createTransaction } from '@/modules/transactions';
import { syncRecurringReminderNotifications } from './reminders';
import {
  findDeletedRecurringRuleById,
  findRecurringRuleById,
  hasRecurringOccurrence,
  insertRecurringRuleRow,
  listDueAutoPostRules,
  listRecurringRulesEnriched,
  restoreRecurringRuleRow,
  softDeleteRecurringRuleRow,
  updateRecurringRuleRow,
} from './repo';
import { advanceDueDate, collectDueOccurrences } from './schedule';
import {
  upsertRecurringRuleSchema,
  type RecurringRuleListItem,
  type UpsertRecurringRuleInput,
} from './schema';

let materializeInFlight: Promise<number> | null = null;

/**
 * Materializes all due auto-post recurring rules up to referenceMs and syncs scheduled reminders.
 * Serialized so concurrent foreground/notification triggers cannot double-post.
 */
export function materializeDueRecurringRules(referenceMs: number = nowMs()): Promise<number> {
  if (materializeInFlight) {
    return materializeInFlight;
  }

  materializeInFlight = (async () => {
    await initializeDatabase();
    const dueRules = await listDueAutoPostRules(referenceMs);
    let postedCount = 0;

    for (const rule of dueRules) {
      const { dueTimestamps, nextDueAfter } = collectDueOccurrences(
        rule.nextDue,
        rule.interval,
        referenceMs
      );

      for (const dueMs of dueTimestamps) {
        const alreadyExists = await hasRecurringOccurrence(rule.id, dueMs);
        if (alreadyExists) {
          continue;
        }

        await createTransaction({
          type: rule.type,
          amountMinor: rule.amountMinor,
          accountId: rule.accountId,
          toAccountId: rule.toAccountId,
          categoryId: rule.categoryId,
          note: rule.note,
          occurredAt: dueMs,
          source: 'recurring',
          recurringId: rule.id,
          needsReview: false,
        });
        postedCount += 1;
      }

      await updateRecurringRuleRow(rule.id, {
        nextDue: nextDueAfter,
        updatedAt: nowMs(),
      });
    }

    const enriched = await listRecurringRulesEnriched();
    await syncRecurringReminderNotifications(enriched, referenceMs);

    return postedCount;
  })().finally(() => {
    materializeInFlight = null;
  });

  return materializeInFlight;
}

export async function getRecurringRulesList(
  referenceMs: number = nowMs()
): Promise<{
  dueReminders: RecurringRuleListItem[];
  rules: RecurringRuleListItem[];
}> {
  await initializeDatabase();
  const rules = await listRecurringRulesEnriched();
  const dueReminders = rules.filter(
    (r) => r.active && r.mode === 'remind_only' && r.nextDue <= referenceMs
  );
  return { dueReminders, rules };
}

export async function createRecurringRule(
  rawInput: UpsertRecurringRuleInput
): Promise<RecurringRuleRow> {
  await initializeDatabase();
  const input = upsertRecurringRuleSchema.parse(rawInput);
  const ts = nowMs();

  const row: RecurringRuleRow = {
    id: createId(ts),
    type: input.type,
    amountMinor: input.amountMinor,
    accountId: input.accountId,
    toAccountId: input.type === 'transfer' ? (input.toAccountId ?? null) : null,
    categoryId: input.type === 'transfer' ? null : (input.categoryId ?? null),
    note: input.note.trim(),
    interval: input.interval,
    nextDue: input.nextDue,
    mode: input.mode,
    active: input.active,
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
  };

  await insertRecurringRuleRow(row);
  await materializeDueRecurringRules(ts);
  return (await findRecurringRuleById(row.id)) ?? row;
}

export async function updateRecurringRule(
  id: string,
  rawInput: UpsertRecurringRuleInput
): Promise<RecurringRuleRow | null> {
  await initializeDatabase();
  const existing = await findRecurringRuleById(id);
  if (!existing) {
    return null;
  }

  const input = upsertRecurringRuleSchema.parse(rawInput);
  const ts = nowMs();

  await updateRecurringRuleRow(id, {
    type: input.type,
    amountMinor: input.amountMinor,
    accountId: input.accountId,
    toAccountId: input.type === 'transfer' ? (input.toAccountId ?? null) : null,
    categoryId: input.type === 'transfer' ? null : (input.categoryId ?? null),
    note: input.note.trim(),
    interval: input.interval,
    nextDue: input.nextDue,
    mode: input.mode,
    active: input.active,
    updatedAt: ts,
  });

  await materializeDueRecurringRules(ts);
  return findRecurringRuleById(id);
}

export async function recordDueReminder(ruleId: string): Promise<boolean> {
  await initializeDatabase();
  const rule = await findRecurringRuleById(ruleId);
  if (!rule) {
    return false;
  }

  const ts = nowMs();
  const alreadyExists = await hasRecurringOccurrence(rule.id, rule.nextDue);
  if (!alreadyExists) {
    await createTransaction({
      type: rule.type,
      amountMinor: rule.amountMinor,
      accountId: rule.accountId,
      toAccountId: rule.toAccountId,
      categoryId: rule.categoryId,
      note: rule.note,
      occurredAt: rule.nextDue,
      source: 'recurring',
      recurringId: rule.id,
      needsReview: false,
    });
  }

  const nextDueAfter = advanceDueDate(rule.nextDue, rule.interval);
  await updateRecurringRuleRow(rule.id, {
    nextDue: nextDueAfter,
    updatedAt: ts,
  });

  const enriched = await listRecurringRulesEnriched();
  await syncRecurringReminderNotifications(enriched, ts);
  return true;
}

export async function skipDueReminder(ruleId: string): Promise<boolean> {
  await initializeDatabase();
  const rule = await findRecurringRuleById(ruleId);
  if (!rule) {
    return false;
  }

  const ts = nowMs();
  const nextDueAfter = advanceDueDate(rule.nextDue, rule.interval);
  await updateRecurringRuleRow(rule.id, {
    nextDue: nextDueAfter,
    updatedAt: ts,
  });

  const enriched = await listRecurringRulesEnriched();
  await syncRecurringReminderNotifications(enriched, ts);
  return true;
}

export async function deleteRecurringRule(id: string): Promise<boolean> {
  await initializeDatabase();
  const existing = await findRecurringRuleById(id);
  if (!existing) {
    return false;
  }

  const ts = nowMs();
  await softDeleteRecurringRuleRow(id, ts);
  const enriched = await listRecurringRulesEnriched();
  await syncRecurringReminderNotifications(enriched, ts);
  return true;
}

export async function restoreRecurringRule(id: string): Promise<boolean> {
  await initializeDatabase();
  const existing = await findDeletedRecurringRuleById(id);
  if (!existing) {
    return false;
  }

  const ts = nowMs();
  await restoreRecurringRuleRow(id, true, ts);
  const enriched = await listRecurringRulesEnriched();
  await syncRecurringReminderNotifications(enriched, ts);
  return true;
}
