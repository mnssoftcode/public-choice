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

export type ThemeColors = {
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;

  border: string;
  borderStrong: string;

  textPrimary: string;
  textSecondary: string;
  textMuted: string;

  primary: string;
  onPrimary: string;

  progressTrack: string;
  progressFill: string;

  // Status colours (badges, validation messages)
  successBackground: string;
  successText: string;
  warningBackground: string;
  warningText: string;
  dangerBackground: string;
  dangerText: string;

  // Chrome
  shadow: string;
  overlay: string;
  dockBackground: string;
  inset: string;

  // Category podium
  podiumSilver: string;
  podiumBronze: string;
  podiumRankText: string;
  trophy: string;
};

export const themes: Record<'light' | 'dark', ThemeColors> = {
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

    successBackground: '#E8F5E9',
    successText: '#256D35',
    warningBackground: '#FFF4DB',
    warningText: '#8A5A00',
    dangerBackground: '#FDECEC',
    dangerText: '#B91C1C',

    shadow: neutral[1000],
    overlay: 'rgba(0, 0, 0, 0.48)',
    dockBackground: 'rgba(255, 255, 255, 0.92)',
    inset: 'rgba(128, 128, 128, 0.07)',

    podiumSilver: '#DCE8FF',
    podiumBronze: '#FCE7A8',
    podiumRankText: '#334155',
    trophy: '#D69E2E',
  },

  dark: {
    background: neutral[950],
    surface: neutral[900],
    surfaceElevated: neutral[900],
    surfaceMuted: neutral[800],

    border: neutral[800],
    borderStrong: neutral[600],

    textPrimary: neutral[50],
    textSecondary: neutral[300],
    textMuted: neutral[400],

    primary: neutral[50],
    onPrimary: neutral[950],

    progressTrack: neutral[700],
    progressFill: neutral[50],

    successBackground: '#12301A',
    successText: '#86D99F',
    warningBackground: '#3A2A06',
    warningText: '#F2C46B',
    dangerBackground: '#3B1414',
    dangerText: '#F59B9B',

    shadow: neutral[1000],
    overlay: 'rgba(0, 0, 0, 0.64)',
    dockBackground: 'rgba(38, 38, 38, 0.94)',
    inset: 'rgba(255, 255, 255, 0.06)',

    podiumSilver: '#2A3A57',
    podiumBronze: '#4A3B12',
    podiumRankText: '#E2E8F0',
    trophy: '#E8B44A',
  },
};

export type ThemeMode = keyof typeof themes;
