import {
  DEFAULT_CURRENCY_CONFIG,
  eventBus,
  setActiveCurrencyConfig,
  type CurrencyConfig,
  type ThemePreference,
} from '@/core';
import { getRawSetting, upsertRawSetting } from './repo';
import {
  SETTING_KEYS,
  booleanSettingSchema,
  currencyConfigSchema,
  lastAccountByTypeSchema,
  numberSettingSchema,
  stringArraySettingSchema,
  themePreferenceSchema,
  type LastAccountByTypeMap,
} from './schema';

export async function getBooleanSetting(key: string, fallback: boolean): Promise<boolean> {
  const raw = await getRawSetting(key);
  if (raw === null) {
    return fallback;
  }

  try {
    const parsed = booleanSettingSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : fallback;
  } catch {
    return fallback;
  }
}

export async function setBooleanSetting(key: string, value: boolean): Promise<void> {
  await upsertRawSetting(key, JSON.stringify(value));
  await eventBus.emit('settings.updated', { key });
}

export async function getNumberSetting(key: string): Promise<number | null> {
  const raw = await getRawSetting(key);
  if (raw === null) {
    return null;
  }
  try {
    const parsed = numberSettingSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function setNumberSetting(key: string, value: number): Promise<void> {
  await upsertRawSetting(key, JSON.stringify(value));
  await eventBus.emit('settings.updated', { key });
}

export async function getStringArraySetting(key: string): Promise<string[]> {
  const raw = await getRawSetting(key);
  if (raw === null) {
    return [];
  }
  try {
    const parsed = stringArraySettingSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export async function setStringArraySetting(key: string, value: string[]): Promise<void> {
  await upsertRawSetting(key, JSON.stringify(value));
  await eventBus.emit('settings.updated', { key });
}

export function getStayOpenAfterSave(): Promise<boolean> {
  return getBooleanSetting(SETTING_KEYS.STAY_OPEN_AFTER_SAVE, false);
}

export function setStayOpenAfterSave(enabled: boolean): Promise<void> {
  return setBooleanSetting(SETTING_KEYS.STAY_OPEN_AFTER_SAVE, enabled);
}

export function getNotificationPromptDismissed(): Promise<boolean> {
  return getBooleanSetting(SETTING_KEYS.NOTIFICATION_PROMPT_DISMISSED, false);
}

export function setNotificationPromptDismissed(dismissed: boolean): Promise<void> {
  return setBooleanSetting(SETTING_KEYS.NOTIFICATION_PROMPT_DISMISSED, dismissed);
}

export async function getThemePreference(): Promise<ThemePreference> {
  const raw = await getRawSetting(SETTING_KEYS.THEME_PREFERENCE);
  if (raw === null) {
    return 'system';
  }
  try {
    const parsed = themePreferenceSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : 'system';
  } catch {
    return 'system';
  }
}

export async function setThemePreference(preference: ThemePreference): Promise<void> {
  await upsertRawSetting(SETTING_KEYS.THEME_PREFERENCE, JSON.stringify(preference));
  await eventBus.emit('settings.updated', { key: SETTING_KEYS.THEME_PREFERENCE });
}

export function getAppLockEnabled(): Promise<boolean> {
  return getBooleanSetting(SETTING_KEYS.APP_LOCK_ENABLED, false);
}

export function setAppLockEnabled(enabled: boolean): Promise<void> {
  return setBooleanSetting(SETTING_KEYS.APP_LOCK_ENABLED, enabled);
}

export function getLastExportedAt(): Promise<number | null> {
  return getNumberSetting(SETTING_KEYS.LAST_EXPORTED_AT);
}

export function setLastExportedAt(epochMs: number): Promise<void> {
  return setNumberSetting(SETTING_KEYS.LAST_EXPORTED_AT, epochMs);
}

export function getBackupReminderSnoozedAt(): Promise<number | null> {
  return getNumberSetting(SETTING_KEYS.BACKUP_REMINDER_SNOOZED_AT);
}

export function setBackupReminderSnoozedAt(epochMs: number): Promise<void> {
  return setNumberSetting(SETTING_KEYS.BACKUP_REMINDER_SNOOZED_AT, epochMs);
}

export function getDisabledIntentWords(): Promise<string[]> {
  return getStringArraySetting(SETTING_KEYS.DISABLED_INTENT_WORDS);
}

export function setDisabledIntentWords(words: string[]): Promise<void> {
  return setStringArraySetting(SETTING_KEYS.DISABLED_INTENT_WORDS, words);
}

export function getNotificationLockscreenVisible(): Promise<boolean> {
  return getBooleanSetting(SETTING_KEYS.NOTIFICATION_LOCKSCREEN_VISIBLE, false);
}

export function setNotificationLockscreenVisible(visible: boolean): Promise<void> {
  return setBooleanSetting(SETTING_KEYS.NOTIFICATION_LOCKSCREEN_VISIBLE, visible);
}

export function getNotificationShowBudget(): Promise<boolean> {
  return getBooleanSetting(SETTING_KEYS.NOTIFICATION_SHOW_BUDGET, true);
}

export function setNotificationShowBudget(show: boolean): Promise<void> {
  return setBooleanSetting(SETTING_KEYS.NOTIFICATION_SHOW_BUDGET, show);
}

export async function getLastAccountByType(): Promise<LastAccountByTypeMap> {
  const raw = await getRawSetting(SETTING_KEYS.LAST_ACCOUNT_BY_TYPE);
  if (raw === null) {
    return {};
  }
  try {
    const parsed = lastAccountByTypeSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

export async function setLastAccountForType(
  type: 'expense' | 'income' | 'transfer',
  accountId: string
): Promise<void> {
  const current = await getLastAccountByType();
  if (current[type] === accountId) {
    return;
  }
  const next: LastAccountByTypeMap = { ...current, [type]: accountId };
  await upsertRawSetting(SETTING_KEYS.LAST_ACCOUNT_BY_TYPE, JSON.stringify(next));
}

export async function getCurrencyConfig(): Promise<CurrencyConfig> {
  const raw = await getRawSetting(SETTING_KEYS.CURRENCY_CONFIG);
  if (raw === null) {
    return DEFAULT_CURRENCY_CONFIG;
  }
  try {
    const parsed = currencyConfigSchema.safeParse(JSON.parse(raw));
    if (parsed.success) {
      setActiveCurrencyConfig(parsed.data);
      return parsed.data;
    }
    return DEFAULT_CURRENCY_CONFIG;
  } catch {
    return DEFAULT_CURRENCY_CONFIG;
  }
}

export async function setCurrencyConfig(config: CurrencyConfig): Promise<void> {
  const validated = currencyConfigSchema.parse(config);
  setActiveCurrencyConfig(validated);
  await upsertRawSetting(SETTING_KEYS.CURRENCY_CONFIG, JSON.stringify(validated));
  await eventBus.emit('settings.updated', { key: SETTING_KEYS.CURRENCY_CONFIG });
  await eventBus.emit('notification.refreshRequested', { reason: 'currency' });
}
