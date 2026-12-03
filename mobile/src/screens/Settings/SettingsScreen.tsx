import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@react-native-vector-icons/ionicons";

import { AppScreen } from "../../components/ui/AppScreen";
import { AppText } from "../../components/ui/AppText";
import { AppCard } from "../../components/ui/AppCard";
import { AppBadge } from "../../components/ui/AppBadge";
import { AppButton } from "../../components/ui/AppButton";
import { AppDivider } from "../../components/ui/AppDivider";
import { EmptyState } from "../../components/ui/EmptyState";

import {
  useAppTheme,
  type ThemePreference,
} from "../../theme/ThemeProvider";
import {
  authService,
  type AnonymousUser,
} from "../../services/auth/authService";
import { votesApi, type MyVote } from "../../services/api/votes";
import { COUNTRIES } from "../../data/countries";

const APPEARANCE_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

function getMaskedId(id: string) {
  return `PC-${id.slice(0, 4).toUpperCase()}-••••-${id.slice(-4).toUpperCase()}`;
}

function getLockStatus(vote: MyVote) {
  if (vote.category.status !== "ACTIVE") {
    return { label: "INACTIVE", tone: "warning" as const };
  }

  if (vote.canChange) {
    return { label: "CHANGE AVAILABLE", tone: "success" as const };
  }

  const remainingMs = new Date(vote.nextChangeAllowedAt).getTime() - Date.now();

  const remainingDays = Math.max(
    1,
    Math.ceil(remainingMs / (24 * 60 * 60 * 1000)),
  );

  return {
    label: `LOCKED ${remainingDays}D`,
    tone: "warning" as const,
  };
}

export function SettingsScreen() {
  const router = useRouter();
  const { colors, preference, setPreference } = useAppTheme();

  const [user, setUser] = useState<AnonymousUser | null>(null);
  const [votes, setVotes] = useState<MyVote[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadIdentity = useCallback(async () => {
    try {
      const token = await authService.getAccessToken();

      if (!token) {
        throw new Error("Your anonymous session is unavailable.");
      }

      const [userResponse, votesResponse] = await Promise.all([
        authService.getCurrentUser(),
        votesApi.getMyVotes(token),
      ]);

      setError(null);
      setUser(userResponse.user);
      setVotes(votesResponse.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your anonymous identity.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshIdentity = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadIdentity();
    } finally {
      setRefreshing(false);
    }
  }, [loadIdentity]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadIdentity();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadIdentity]);

  const openBallot = (vote: MyVote) => {
    router.push({
      pathname: "/voting/[categoryId]",
      params: {
        categoryId: vote.category.slug,
        pendingVotePersonSlug: vote.person.slug,
      },
    });
  };

  const showPrivacyInfo = () => {
    Alert.alert(
      "Anonymous identity",
      "Your account uses an anonymous device identity. Your access token is stored securely on your device. No email address or phone number is required. Device-based recovery depends on the platform identifier remaining available.",
    );
  };

  if (loading) {
    return (
      <AppScreen>
        <View style={styles.statusContainer}>
          <ActivityIndicator size="large" color={colors.textPrimary} />
          <AppText variant="bodySmall" tone="muted">
            Loading anonymous identity...
          </AppText>
        </View>
      </AppScreen>
    );
  }

  if (error || !user) {
    return (
      <AppScreen>
        <View style={styles.statusContainer}>
          <AppText variant="subheading">Identity unavailable</AppText>

          <AppText variant="bodySmall" tone="secondary">
            {error ?? "Unable to retrieve your account."}
          </AppText>

          <AppButton
            title="Try Again"
            onPress={() => {
              setLoading(true);
              setError(null);
              void loadIdentity();
            }}
          />
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen
      refreshing={refreshing}
      onRefresh={() => void refreshIdentity()}
    >
      <View style={styles.container}>
        {/* Page title */}
        <View style={styles.heading}>
          <AppText variant="mono" tone="muted">
            YOUR PUBLIC CHOICE ACCOUNT
          </AppText>
          <AppText variant="display">Your Account</AppText>
        </View>

        {/* Account identity */}
        <AppCard variant="elevated" padding={20} style={styles.identityCard}>
          <View style={styles.identityHeader}>
            <AppText variant="mono" tone="muted">
              ANONYMOUS ACCOUNT ID
            </AppText>

            <AppBadge
              label={user.status}
              tone={user.status === "ACTIVE" ? "success" : "warning"}
            />
          </View>

          <View
            style={[styles.maskedId, { backgroundColor: colors.surfaceMuted }]}
          >
            <AppText variant="monoMedium">{getMaskedId(user.id)}</AppText>
          </View>

          {user.createdAt ? (
            <AppText variant="bodySmall" tone="secondary">
              Account created {new Date(user.createdAt).toLocaleDateString()}
            </AppText>
          ) : null}

          <AppText variant="bodySmall" tone="secondary">
            Country: {COUNTRIES.find((country) => country.code === user.countryCode)?.name ?? user.countryCode}
          </AppText>

          <AppButton
            title="How Your Anonymous Account Works"
            variant="secondary"
            fullWidth
            onPress={showPrivacyInfo}
          />
        </AppCard>

        {/* Appearance */}
        <AppCard variant="elevated" padding={19} style={styles.appearanceCard}>
          <View style={styles.sectionHeader}>
            <AppText variant="bodyMedium">APPEARANCE</AppText>
          </View>

          <View
            accessibilityRole="radiogroup"
            style={[
              styles.segmentedControl,
              { backgroundColor: colors.surfaceMuted },
            ]}
          >
            {APPEARANCE_OPTIONS.map((option) => {
              const selected = preference === option.value;

              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${option.label} appearance`}
                  onPress={() => setPreference(option.value)}
                  style={[
                    styles.segment,
                    selected && {
                      backgroundColor: colors.background,
                      shadowColor: colors.shadow,
                    },
                    selected && styles.segmentSelected,
                  ]}
                >
                  <AppText
                    variant="bodyMedium"
                    tone={selected ? "primary" : "muted"}
                  >
                    {option.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>

          <AppText variant="caption" tone="muted">
            {preference === "system"
              ? "Matches your device's light or dark setting."
              : `Always uses the ${preference} theme.`}
          </AppText>
        </AppCard>

        {/* Account tools and legal information */}
        <AppCard variant="elevated" padding={17} style={styles.navigationCard}>
          <AppText variant="bodyMedium">ACCOUNT & APP SETTINGS</AppText>

          <Pressable
            onPress={() => router.push("/preferences")}
            style={styles.navigationRow}
          >
            <Ionicons name="language-outline" size={21} color={colors.textSecondary} />
            <View style={styles.navigationCopy}>
              <AppText variant="bodyMedium">Language & Country</AppText>
              <AppText variant="caption" tone="muted">Choose your preferred language and country.</AppText>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>

          <AppDivider />

          <Pressable
            onPress={() => router.push("/votes")}
            style={styles.navigationRow}
          >
            <Ionicons name="time-outline" size={21} color={colors.textSecondary} />
            <View style={styles.navigationCopy}>
              <AppText variant="bodyMedium">Active Ballots & Vote History</AppText>
              <AppText variant="caption" tone="muted">Review your current votes and past changes.</AppText>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>

          <AppDivider />

          <Pressable
            onPress={() => router.push("/legal/terms")}
            style={styles.navigationRow}
          >
            <Ionicons name="document-text-outline" size={21} color={colors.textSecondary} />
            <View style={styles.navigationCopy}>
              <AppText variant="bodyMedium">Terms & Conditions</AppText>
              <AppText variant="caption" tone="muted">Read the rules for using Public Choice.</AppText>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>

          <AppDivider />

          <Pressable
            onPress={() => router.push("/legal/privacy")}
            style={styles.navigationRow}
          >
            <Ionicons name="shield-checkmark-outline" size={21} color={colors.textSecondary} />
            <View style={styles.navigationCopy}>
              <AppText variant="bodyMedium">Privacy Policy</AppText>
              <AppText variant="caption" tone="muted">Learn what information the app stores.</AppText>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
        </AppCard>

        {/* Active ballots */}
        <AppCard variant="elevated" padding={19} style={styles.ballotsCard}>
          <View style={styles.sectionHeader}>
            <AppText variant="bodyMedium">ACTIVE BALLOTS</AppText>

            <Pressable onPress={() => router.push("/votes")}>
              <AppText variant="bodyMedium">View all →</AppText>
            </Pressable>
          </View>

          {votes.length > 0 ? (
            <View style={styles.ballotList}>
              {votes.slice(0, 3).map((vote) => {
                const lock = getLockStatus(vote);

                return (
                  <Pressable
                    key={vote.id}
                    onPress={() => openBallot(vote)}
                    style={[
                      styles.ballotItem,
                      { backgroundColor: colors.surfaceMuted },
                    ]}
                  >
                    <View style={styles.ballotPerson}>
                      <AppText variant="bodyMedium">{vote.person.name}</AppText>

                      <AppText variant="caption" tone="muted">
                        {vote.category.name}
                      </AppText>
                    </View>

                    <AppBadge label={lock.label} tone={lock.tone} />
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <EmptyState
              title="No active ballots"
              description="Your current category choices will appear here."
            />
          )}
        </AppCard>

        {/* Governance */}
        <AppCard variant="elevated" padding={19} style={styles.governanceCard}>
          <AppText variant="bodyMedium">HOW VOTING WORKS</AppText>

          <View style={styles.governanceRows}>
            <View style={styles.governanceRow}>
              <AppText variant="bodySmall" tone="secondary">
                Vote change period
              </AppText>
              <AppBadge label="7 DAYS" />
            </View>

            <AppDivider />

            <View style={styles.governanceRow}>
              <AppText variant="bodySmall" tone="secondary">
                Person suggestion support
              </AppText>
              <AppBadge label="100 SUPPORTS" />
            </View>

            <AppDivider />

            <View style={styles.governanceRow}>
              <AppText variant="bodySmall" tone="secondary">
                Category suggestion support
              </AppText>
              <AppBadge label="500 SUPPORTS" />
            </View>

            <AppDivider />

            <View style={styles.governanceRow}>
              <AppText variant="bodySmall" tone="secondary">
                Application Version
              </AppText>
              <AppText variant="mono" tone="muted">
                1.0.0
              </AppText>
            </View>
          </View>
        </AppCard>

        <AppText variant="caption" tone="muted" style={styles.footer}>
          Public Choice · Worldwide community rankings
        </AppText>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  appearanceCard: {
    borderRadius: 28,
    gap: 14,
  },
  segmentedControl: {
    flexDirection: "row",
    borderRadius: 14,
    padding: 3,
  },
  segment: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 9,
    borderRadius: 11,
  },
  segmentSelected: {
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  container: {
    gap: 19,
    paddingBottom: 80,
  },
  heading: {
    gap: 5,
  },
  identityCard: {
    borderRadius: 29,
    gap: 14,
  },
  identityHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  maskedId: {
    paddingHorizontal: 15,
    paddingVertical: 15,
    borderRadius: 17,
  },
  navigationCard: {
    borderRadius: 25,
    gap: 13,
  },
  navigationRow: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  navigationCopy: {
    flex: 1,
    gap: 3,
  },
  ballotsCard: {
    borderRadius: 28,
    gap: 15,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  ballotList: {
    gap: 9,
  },
  ballotItem: {
    minHeight: 66,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  ballotPerson: {
    flex: 1,
    gap: 3,
  },
  governanceCard: {
    borderRadius: 28,
    gap: 16,
  },
  governanceRows: {
    gap: 13,
  },
  governanceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  footer: {
    textAlign: "center",
  },
  statusContainer: {
    flex: 1,
    minHeight: 300,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
  },
});
