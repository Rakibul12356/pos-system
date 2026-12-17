import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useThemeStore = create(
  persist(
    (set, get) => ({
      theme: 'light',
      toggle: () => {
        const next = get().theme === 'dark' ? 'light' : 'dark';
        document.documentElement.classList.toggle('dark', next === 'dark');
        set({ theme: next });
      },
      apply: () => {
        document.documentElement.classList.toggle('dark', get().theme === 'dark');
      },
    }),
    { name: 'dokaan-theme' },
  ),
);
