
export const neutral = {
  0: '#FFFFFF',
  50: '#FAFAFA',
  100: '#F5F5F5',
  200: '#E5E5E5',
  300: '#D4D4D4',
  400: '#A3A3A3',
  500: '#737373',
  600: '#525252',
  700: '#404040',
  800: '#262626',
  900: '#171717',
  950: '#0A0A0A',
  1000: '#000000',
} as const;

export const themes = {
  light: {
    background: neutral[0],
    surface: neutral[50],
    surfaceElevated: neutral[0],
    surfaceMuted: neutral[100],

    border: neutral[200],
    borderStrong: neutral[300],

    textPrimary: neutral[900],
    textSecondary: neutral[600],
    textMuted: neutral[500],

    primary: neutral[900],
    onPrimary: neutral[0],

    progressTrack: neutral[200],
    progressFill: neutral[900],
  },

  dark: {
    background: neutral[950],
    surface: neutral[900],
    surfaceElevated: neutral[800],
    surfaceMuted: neutral[700],

    border: neutral[800],
    borderStrong: neutral[600],

    textPrimary: neutral[50],
    textSecondary: neutral[300],
    textMuted: neutral[400],

    primary: neutral[50],
    onPrimary: neutral[950],

    progressTrack: neutral[700],
    progressFill: neutral[50],
  },
} as const;

export type ThemeMode = keyof typeof themes;

export type ThemeColors = (typeof themes)[ThemeMode];
