import { create } from 'zustand'

export type ThemeMode = 'dark' | 'light'

const STORAGE_KEY = 'trace-theme'

function readStoredTheme(): ThemeMode {
  try {
    const val = window.localStorage.getItem(STORAGE_KEY)
    return val === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export function applyThemeToDocument(theme: ThemeMode): void {
  const root = document.documentElement
  if (theme === 'dark') {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
}

interface ThemeState {
  theme: ThemeMode
  setTheme: (theme: ThemeMode) => void
  toggleTheme: () => void
  syncFromStorage: () => void
}

const initialTheme = readStoredTheme()
applyThemeToDocument(initialTheme)

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: initialTheme,
  setTheme: (theme) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // ignore storage errors
    }
    applyThemeToDocument(theme)
    set({ theme })
  },
  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark'
    get().setTheme(next)
  },
  syncFromStorage: () => {
    const stored = readStoredTheme()
    applyThemeToDocument(stored)
    set({ theme: stored })
  }
}))
