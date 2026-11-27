import { z } from 'zod';

export { settings, type SettingRow } from '@/core/db/schema';

export const SETTING_KEYS = {
  STAY_OPEN_AFTER_SAVE: 'capture.stayOpenAfterSave',
  NOTIFICATION_PROMPT_DISMISSED: 'notification.permissionPromptDismissed',
  NOTIFICATION_LOCKSCREEN_VISIBLE: 'notification.lockScreenVisible',
  NOTIFICATION_SHOW_BUDGET: 'notification.showBudgetLine',
  LAST_ACCOUNT_BY_TYPE: 'capture.lastAccountByType',
  THEME_PREFERENCE: 'app.themePreference',
  APP_LOCK_ENABLED: 'security.appLockEnabled',
  LAST_EXPORTED_AT: 'backup.lastExportedAt',
  BACKUP_REMINDER_SNOOZED_AT: 'backup.reminderSnoozedAt',
  DISABLED_INTENT_WORDS: 'parser.disabledIntentWords',
  CURRENCY_CONFIG: 'app.currency',
} as const;

export const currencyConfigSchema = z.object({
  code: z.string().min(1).max(8),
  symbol: z.string().min(1).max(8),
  minorDecimals: z.union([z.literal(0), z.literal(2)]),
  grouping: z.enum(['indian', 'standard']),
});

export type CurrencyConfigSetting = z.infer<typeof currencyConfigSchema>;

export const booleanSettingSchema = z.boolean();
export const themePreferenceSchema = z.enum(['system', 'light', 'dark']);
export const numberSettingSchema = z.number().int().nonnegative();
export const stringArraySettingSchema = z.array(z.string());
export const lastAccountByTypeSchema = z.object({
  expense: z.string().min(1).optional(),
  income: z.string().min(1).optional(),
  transfer: z.string().min(1).optional(),
});

export type LastAccountByTypeMap = z.infer<typeof lastAccountByTypeSchema>;
