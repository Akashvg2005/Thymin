import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { ThemeId, UiStyle } from '../types/domain';

const THEME_STORAGE_KEY = 'mindmotion_theme';
const UI_STYLE_STORAGE_KEY = 'thymin_ui_style';
const THEME_BG: Record<ThemeId, string> = {
  calm: '#f3efe7',
  night: '#141d18',
  ember: '#2b1d17',
};

interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (next: ThemeId) => void;
  uiStyle: UiStyle;
  setUiStyle: (next: UiStyle) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function applyThemeToDocument(theme: ThemeId) {
  document.documentElement.setAttribute('data-theme', theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_BG[theme]);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage restrictions
  }
}

function applyUiStyleToDocument(uiStyle: UiStyle) {
  document.documentElement.setAttribute('data-ui', uiStyle);
  try {
    localStorage.setItem(UI_STYLE_STORAGE_KEY, uiStyle);
  } catch {
    // Ignore storage restrictions
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'calm' || saved === 'night' || saved === 'ember') return saved;
    } catch {
      // Ignore storage restrictions
    }
    return 'calm';
  });

  const [uiStyle, setUiStyleState] = useState<UiStyle>(() => {
    try {
      const saved = localStorage.getItem(UI_STYLE_STORAGE_KEY);
      if (saved === 'liquid' || saved === 'classic') return saved;
    } catch {
      // Ignore storage restrictions
    }
    return 'liquid';
  });

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    applyUiStyleToDocument(uiStyle);
  }, [uiStyle]);

  const setTheme = useCallback((next: ThemeId) => {
    setThemeState(next);
    applyThemeToDocument(next);
  }, []);

  const setUiStyle = useCallback((next: UiStyle) => {
    setUiStyleState(next);
    applyUiStyleToDocument(next);
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, uiStyle, setUiStyle }}>
      {children}
    </ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
