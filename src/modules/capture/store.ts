import { create } from 'zustand';

import type { TransactionType } from '@/modules/transactions';
import type { CaptureContextData } from './service';

interface CaptureUIState {
  sessionId: number;
  presetType: TransactionType;
  cachedContext: CaptureContextData | null;
  bumpSession: (presetType?: TransactionType) => void;
  setCachedContext: (ctx: CaptureContextData) => void;
}

export const useCaptureStore = create<CaptureUIState>((set) => ({
  sessionId: 0,
  presetType: 'expense',
  cachedContext: null,
  bumpSession: (presetType = 'expense') =>
    set((state) => ({
      sessionId: state.sessionId + 1,
      presetType,
    })),
  setCachedContext: (cachedContext) => set({ cachedContext }),
}));
