import { create } from 'zustand';

export interface UndoItem {
  id: number;
  message: string;
  undoLabel: string;
  expiresAt: number;
  onUndo: () => Promise<void> | void;
}

interface UndoState {
  current: UndoItem | null;
  showUndo: (
    message: string,
    onUndo: () => Promise<void> | void,
    options?: { undoLabel?: string; durationMs?: number }
  ) => void;
  dismissUndo: (id?: number) => void;
}

let seq = 1;

export const useUndoStore = create<UndoState>((set) => ({
  current: null,
  showUndo: (message, onUndo, options) => {
    const id = seq++;
    const durationMs = options?.durationMs ?? 5000;
    set({
      current: {
        id,
        message,
        undoLabel: options?.undoLabel ?? 'Undo',
        expiresAt: Date.now() + durationMs,
        onUndo,
      },
    });
  },
  dismissUndo: (id) =>
    set((state) => {
      if (!state.current) {
        return state;
      }
      if (id !== undefined && state.current.id !== id) {
        return state;
      }
      return { current: null };
    }),
}));
