import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { Appearance, useColorScheme } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as SystemUI from 'expo-system-ui';

import { themes, type ThemeColors, type ThemeMode } from './colors';

export type ThemePreference = 'system' | ThemeMode;

const PREFERENCE_KEY = 'public-choice.theme-preference';

function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

type ThemeContextValue = {
  /** The theme currently on screen. */
  mode: ThemeMode;
  /** What the user picked: follow the device, or force light/dark. */
  preference: ThemePreference;
  colors: ThemeColors;
  setPreference: (preference: ThemePreference) => void;
  /** Kept for existing callers: switches between forced light and dark. */
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(
  undefined,
);

export function ThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] =
    useState<ThemePreference>('system');

  // Restore the saved choice once on launch.
  useEffect(() => {
    let cancelled = false;

    SecureStore.getItemAsync(PREFERENCE_KEY)
      .then((stored) => {
        if (!cancelled && isThemePreference(stored)) {
          setPreferenceState(stored);
        }
      })
      .catch(() => {
        // Unreadable storage simply means we follow the device.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Keep native UI (alerts, keyboard, pickers) in step with the app theme.
  useEffect(() => {
    Appearance.setColorScheme(
      preference === 'system' ? 'unspecified' : preference,
    );
  }, [preference]);

  const mode: ThemeMode =
    preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : preference;

  const colors = themes[mode];

  // Root view colour shows behind screens during transitions and the keyboard.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => {
      // Cosmetic only.
    });
  }, [colors.background]);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    SecureStore.setItemAsync(PREFERENCE_KEY, next).catch(() => {
      // The choice still applies for this session.
    });
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      preference,
      colors,
      setPreference,
      setMode: setPreference,
      toggleMode: () => {
        setPreference(mode === 'light' ? 'dark' : 'light');
      },
    }),
    [mode, preference, colors, setPreference],
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useAppTheme must be used inside ThemeProvider');
  }

  return context;
}
