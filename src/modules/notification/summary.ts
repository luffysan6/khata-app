import { formatMoney } from '@/core/money';
import type { NotificationSummaryContributor } from '@/core/registry';

export function formatOngoingSummaryTitle(
  todayExpenseMinor: number,
  monthExpenseMinor: number
): string {
  return `Today ${formatMoney(todayExpenseMinor)} · Month ${formatMoney(monthExpenseMinor)}`;
}

export function formatSavedFeedbackTitle(
  amountMinor: number,
  categoryName: string | null
): string {
  const amount = formatMoney(amountMinor);
  return categoryName ? `Saved ${amount} · ${categoryName}` : `Saved ${amount}`;
}

export async function buildOngoingNotificationContent(
  todayExpenseMinor: number,
  monthExpenseMinor: number,
  contributors: readonly NotificationSummaryContributor[]
): Promise<{ title: string; body?: string }> {
  const title = formatOngoingSummaryTitle(todayExpenseMinor, monthExpenseMinor);
  const lines: string[] = [];

  for (const contribute of contributors) {
    try {
      const line = await contribute();
      if (line && line.trim().length > 0) {
        lines.push(line.trim());
      }
    } catch {
      // Contributor errors should never block the ongoing summary notification.
    }
  }

  if (lines.length === 0) {
    return { title };
  }

  return {
    title,
    body: lines.join(' · '),
  };
}
