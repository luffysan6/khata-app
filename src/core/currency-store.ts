import { create } from 'zustand';

import {
  getActiveCurrencyConfig,
  setActiveCurrencyConfig,
  type CurrencyConfig,
} from './money';

interface CurrencyStoreState {
  currency: CurrencyConfig;
  setCurrency: (config: CurrencyConfig) => void;
}

export const useCurrencyStore = create<CurrencyStoreState>((set) => ({
  currency: getActiveCurrencyConfig(),
  setCurrency: (currency) => {
    setActiveCurrencyConfig(currency);
    set({ currency: getActiveCurrencyConfig() });
  },
}));

export function useCurrencyConfig(): CurrencyConfig {
  return useCurrencyStore((s) => s.currency);
}
