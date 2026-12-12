import { create } from 'zustand';
import type { AppNotification, ToastItem } from '../types';

type ThemeMode = 'light' | 'dark';

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  const saved = window.localStorage.getItem('eventcampus-theme');
  if (saved === 'dark' || saved === 'light') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyThemeToDom(theme: ThemeMode) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

interface UIState {
  theme: ThemeMode;
  mobileMoreOpen: boolean;
  notificationsOpen: boolean;
  toasts: ToastItem[];
  notifications: AppNotification[];
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  setMobileMoreOpen: (open: boolean) => void;
  setNotificationsOpen: (open: boolean) => void;
  setNotifications: (items: AppNotification[]) => void;
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  removeToast: (id: string) => void;
}

const initialTheme = getInitialTheme();
applyThemeToDom(initialTheme);

export const useUIStore = create<UIState>((set) => ({
  theme: initialTheme,
  mobileMoreOpen: false,
  notificationsOpen: false,
  toasts: [],
  notifications: [],

  toggleTheme: () =>
    set((state) => {
      const next: ThemeMode = state.theme === 'dark' ? 'light' : 'dark';
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('eventcampus-theme', next);
      }
      applyThemeToDom(next);
      return { theme: next };
    }),

  setTheme: (theme) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('eventcampus-theme', theme);
    }
    applyThemeToDom(theme);
    set({ theme });
  },

  setMobileMoreOpen: (open) => set({ mobileMoreOpen: open }),
  setNotificationsOpen: (open) => set({ notificationsOpen: open }),
  setNotifications: (notifications) => set({ notifications }),

  addToast: (toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { ...toast, id }],
    }));
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, 4000);
  },

  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));
