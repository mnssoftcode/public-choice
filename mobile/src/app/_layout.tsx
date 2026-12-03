import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';

import { AppButton } from '../components/ui/AppButton';
import { AppText } from '../components/ui/AppText';
import { ThemeProvider, useAppTheme } from '../theme/ThemeProvider';

function ThemedStack() {
  const { colors, mode } = useAppTheme();

  return (
    <>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: colors.background,
          },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="category/[slug]" />
        <Stack.Screen name="person/[slug]" />
        <Stack.Screen name="voting/[categoryId]" />
        <Stack.Screen name="categories" />
        <Stack.Screen name="people" />
        <Stack.Screen name="votes" />
        <Stack.Screen name="preferences" />
        <Stack.Screen name="legal/terms" />
        <Stack.Screen name="legal/privacy" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <ThemedStack />
    </ThemeProvider>
  );
}

function CrashFallback({ error, retry }: ErrorBoundaryProps) {
  const { colors, mode } = useAppTheme();

  return (
    <View
      style={[styles.fallback, { backgroundColor: colors.background }]}
    >
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <AppText variant="subheading">Something went wrong</AppText>
      <AppText variant="bodySmall" tone="secondary" style={styles.message}>
        The app hit an unexpected problem. Your votes and proposals are
        safe on the server.
      </AppText>
      {__DEV__ ? (
        <AppText variant="caption" tone="muted" style={styles.message}>
          {error.message}
        </AppText>
      ) : null}
      <AppButton title="Try Again" onPress={() => void retry()} />
    </View>
  );
}

// Expo Router renders this instead of a blank screen when any route crashes.
export function ErrorBoundary(props: ErrorBoundaryProps) {
  return (
    <ThemeProvider>
      <CrashFallback {...props} />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  fallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 14,
  },
  message: {
    textAlign: 'center',
  },
});
