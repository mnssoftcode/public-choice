import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

import { AppScreen } from '../../components/ui/AppScreen';
import { AppText } from '../../components/ui/AppText';
import { AppCard } from '../../components/ui/AppCard';
import { AppButton } from '../../components/ui/AppButton';
import { AppBadge } from '../../components/ui/AppBadge';
import { AppProgressBar } from '../../components/ui/AppProgressBar';

import { useAppTheme } from '../../theme/ThemeProvider';
import { initializeAuth } from '../../services/auth/initializeAuth';

export default function SplashScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const startAuthentication = useCallback(async () => {
    try {
      await initializeAuth();
      setError(null);
      router.replace('/(tabs)');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to initialize your anonymous account.',
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void startAuthentication();
    }, 0);

    return () => clearTimeout(timer);
  }, [startAuthentication]);

  return (
    <AppScreen scroll={false} contentContainerStyle={styles.screenContent}>
      <View style={styles.container}>
        {/* Edition header */}
        <View style={styles.topBar}>
          {/* <AppText variant="mono" tone="muted">
            EDITION 2026
          </AppText>

          <AppBadge label="ZERO-PII PROTOCOL" /> */}
        </View>

        {/* Brand introduction */}
        <View style={styles.hero}>
          <View style={styles.logoArea}>
            <View
              style={[
                styles.outerRing,
                { backgroundColor: colors.surfaceMuted },
              ]}
            />

            <View
              style={[
                styles.middleRing,
                { backgroundColor: colors.surfaceMuted },
              ]}
            />

            <View
              style={[
                styles.logo,
                { backgroundColor: colors.primary },
              ]}
            >
              <AppText
                variant="display"
                style={{ color: colors.onPrimary, fontSize: 34 }}
              >
                PC
              </AppText>
            </View>
          </View>

          <AppText variant="display" style={styles.brand}>
            Public Choice
          </AppText>

          <AppText
            variant="body"
            tone="secondary"
            style={styles.description}
          >
            Discover people and vote for your favourites. Rankings are based on votes from the Public Choice community.
          </AppText>

          {/* Anonymous account initialization */}
          <AppCard
            variant="elevated"
            padding={18}
            style={styles.identityCard}
          >
            <View style={styles.identityHeader}>
              <AppText variant="mono" tone="muted">
                ANONYMOUS IDENTITY
              </AppText>

              <AppBadge
                label={error ? 'RETRY REQUIRED' : loading ? 'INITIALIZING' : 'READY'}
                tone={error ? 'warning' : 'success'}
              />
            </View>

            <View
              style={[
                styles.tokenPlaceholder,
                { backgroundColor: colors.surfaceMuted },
              ]}
            >
              <AppText variant="monoMedium">
                •••• •••• •••• ••••
              </AppText>
            </View>

            {loading ? (
              <View style={styles.statusRow}>
                <ActivityIndicator color={colors.textPrimary} size="small" />
                <AppText variant="bodySmall" tone="secondary">
                  Securing your anonymous identity...
                </AppText>
              </View>
            ) : error ? (
              <View style={styles.errorContent}>
                <AppText variant="bodySmall" tone="secondary">
                  {error}
                </AppText>
              </View>
            ) : (
              <>
                <AppProgressBar progress={100} height={6} />

                <AppText variant="bodySmall" tone="secondary">
                  Your anonymous account is ready. No email or phone
                  number is required.
                </AppText>
              </>
            )}
          </AppCard>
        </View>

        {/* Bottom action */}
        <View style={styles.bottom}>
          {error ? (
            <AppButton
              title="Retry Authentication →"
              fullWidth
              size="large"
              onPress={() => {
                setLoading(true);
                setError(null);
                void startAuthentication();
              }}
            />
          ) : (
            <AppButton
              title="Initializing Public Choice..."
              fullWidth
              size="large"
              disabled
              onPress={() => undefined}
            />
          )}

          <AppText variant="mono" tone="muted" style={styles.rules}>
            1 VOTE / CATEGORY · 7-DAY LOCK RULE
          </AppText>
        </View>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    flex: 1,
  },
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  hero: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    gap: 17,
    paddingVertical: 22,
  },
  logoArea: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  outerRing: {
    position: 'absolute',
    width: 112,
    height: 112,
    borderRadius: 34,
    opacity: 0.42,
  },
  middleRing: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 30,
    opacity: 0.7,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 27,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brand: {
    textAlign: 'center',
    fontSize: 40,
  },
  description: {
    maxWidth: 300,
    textAlign: 'center',
    lineHeight: 24,
  },
  identityCard: {
    width: '100%',
    borderRadius: 28,
    gap: 13,
    marginTop: 8,
  },
  identityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tokenPlaceholder: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 16,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  errorContent: {
    gap: 8,
  },
  bottom: {
    gap: 13,
  },
  rules: {
    textAlign: 'center',
  },
});
