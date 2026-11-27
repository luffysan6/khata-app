import { describe, expect, it, vi } from 'vitest';

import {
  endOfDayMs,
  endOfMonthMs,
  formatDayHeader,
  formatMonthLabel,
  startOfDayMs,
  startOfMonthMs,
  toDayKey,
} from '../dates';
import { EventBus } from '../event-bus';
import { formatIndianInteger, formatMoney, parseRupeesToMinor, sumMinor } from '../money';
import { ModuleRegistry } from '../registry';
import { darkColors, lightColors, spacing, touch } from '../theme';
import { createId } from '../ulid';

describe('money utils', () => {
  it('formats Indian digit grouping accurately', () => {
    expect(formatIndianInteger(0)).toBe('0');
    expect(formatIndianInteger(250)).toBe('250');
    expect(formatIndianInteger(1250)).toBe('1,250');
    expect(formatIndianInteger(124500)).toBe('1,24,500');
    expect(formatIndianInteger(12456789)).toBe('1,24,56,789');
  });

  it('formats minor units without floating-point artifacts', () => {
    expect(formatMoney(25000)).toBe('₹250');
    expect(formatMoney(25050)).toBe('₹250.50');
    expect(formatMoney(25005)).toBe('₹250.05');
    expect(formatMoney(124567850)).toBe('₹12,45,678.50');
    expect(formatMoney(500000, { showSign: true })).toBe('+₹5,000');
    expect(formatMoney(-125000)).toBe('-₹1,250');
    expect(formatMoney(25000, { showDecimals: 'always' })).toBe('₹250.00');
  });

  it('parses rupee strings into integer paise', () => {
    expect(parseRupeesToMinor('250')).toBe(25000);
    expect(parseRupeesToMinor('1,24,500.5')).toBe(12450050);
    expect(parseRupeesToMinor('₹49.99')).toBe(4999);
    expect(parseRupeesToMinor('0.05')).toBe(5);
    expect(parseRupeesToMinor('')).toBeNull();
    expect(parseRupeesToMinor('abc')).toBeNull();
    expect(parseRupeesToMinor('-10')).toBeNull();
    expect(parseRupeesToMinor('12.345')).toBeNull();
  });

  it('sums integer minor units accurately', () => {
    expect(sumMinor([10, 20, 30])).toBe(60);
    expect(sumMinor([1999, -500, 1])).toBe(1500);
  });
});

describe('date utils', () => {
  it('computes day and month boundaries and formats headers', () => {
    const ref = new Date(2026, 10, 26, 15, 30, 0, 0).getTime();
    const yesterday = new Date(2026, 10, 25, 9, 0, 0, 0).getTime();
    const earlier = new Date(2026, 10, 20, 12, 0, 0, 0).getTime();

    expect(startOfDayMs(ref)).toBeLessThan(ref);
    expect(endOfDayMs(ref)).toBeGreaterThan(ref);
    expect(startOfMonthMs(ref)).toBe(new Date(2026, 10, 1, 0, 0, 0, 0).getTime());
    expect(endOfMonthMs(ref)).toBeGreaterThanOrEqual(endOfDayMs(ref));
    expect(toDayKey(ref)).toBe('2026-11-26');
    expect(formatDayHeader(ref, ref)).toBe('Today');
    expect(formatDayHeader(yesterday, ref)).toBe('Yesterday');
    expect(formatDayHeader(earlier, ref)).toBe('Fri, 20 Nov');
    expect(formatMonthLabel(ref)).toBe('November 2026');
  });
});

describe('ulid generator', () => {
  it('creates sortable 26-char ULIDs', () => {
    const a = createId(1700000000000);
    const b = createId(1700000000000);
    expect(a).toHaveLength(26);
    expect(b).toHaveLength(26);
    expect(b > a).toBe(true);
  });
});

describe('event bus and module registry', () => {
  it('wires module events and respects unsubscribe', async () => {
    const bus = new EventBus();
    const registry = new ModuleRegistry();
    const createdSpy = vi.fn();

    registry.register({
      id: 'budgets',
      name: 'Budgets',
      tabs: [{ id: 'budgets', label: 'Budgets', route: '/budgets', order: 2, icon: 'pie-chart' }],
      onEvent: {
        'transaction.created': createdSpy,
      },
    });

    registry.register({
      id: 'ledger',
      name: 'Ledger',
      tabs: [{ id: 'ledger', label: 'Ledger', route: '/ledger', order: 1, icon: 'list' }],
    });

    const unwire = registry.wireEvents(bus);
    await bus.emit('transaction.created', {
      id: '01TEST',
      type: 'expense',
      amountMinor: 25000,
      accountId: 'acc1',
      categoryId: null,
      occurredAt: 1700000000000,
    });

    expect(createdSpy).toHaveBeenCalledTimes(1);
    expect(registry.getTabs().map((t) => t.id)).toEqual(['ledger', 'budgets']);

    unwire();
    await bus.emit('transaction.created', {
      id: '02TEST',
      type: 'expense',
      amountMinor: 10000,
      accountId: 'acc1',
      categoryId: null,
      occurredAt: 1700000000001,
    });

    expect(createdSpy).toHaveBeenCalledTimes(1);
  });
});

function relativeLuminance(hex: string): number {
  const parts = hex.replace('#', '').match(/.{2}/g);
  if (!parts || parts.length !== 3) {
    throw new Error(`Invalid hex color: ${hex}`);
  }
  const channels = parts.map((part) => {
    const value = Number.parseInt(part, 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(bg: string, fg: string): number {
  const l1 = relativeLuminance(bg);
  const l2 = relativeLuminance(fg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

describe('minimal theme tokens and WCAG AA contrast', () => {
  it('enforces the 4pt spacing scale and 48dp minimum touch target', () => {
    expect(Object.values(spacing)).toEqual([4, 8, 12, 16, 24, 32]);
    expect(touch.minTarget).toBeGreaterThanOrEqual(48);
  });

  it('passes WCAG 2.2 AA (>= 4.5:1) across Light and Dark surfaces', () => {
    for (const palette of [lightColors, darkColors]) {
      const surfaces = [palette.bg.canvas, palette.bg.surface, palette.bg.subtle];
      const foregrounds = [
        palette.ink.primary,
        palette.ink.secondary,
        palette.ink.muted,
        palette.accentInk,
        palette.money.income,
        palette.money.expense,
        palette.money.danger,
        palette.money.warning,
      ];
      for (const bg of surfaces) {
        for (const fg of foregrounds) {
          expect(contrastRatio(bg, fg)).toBeGreaterThanOrEqual(4.5);
        }
      }
      expect(contrastRatio(palette.accent, palette.onAccent)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
