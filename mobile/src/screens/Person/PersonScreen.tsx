import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  View,
  StyleSheet,
  Pressable,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import { AppScreen } from "../../components/ui/AppScreen";
import { AppText } from "../../components/ui/AppText";
import { AppCard } from "../../components/ui/AppCard";
import { AppButton } from "../../components/ui/AppButton";
import { useAppTheme } from "../../theme/ThemeProvider";
import { useGoBack } from '../../navigation/useGoBack';
import {
  peopleApi,
  type PersonProfile,
  type PersonStatisticsResponse,
} from "../../services/api/people";

type PersonStatistics = PersonStatisticsResponse["data"];

function compactNumber(value: number) {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}m`;
  }

  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1)}k`;
  }

  return value.toLocaleString();
}

function getMonogram(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function PersonProfileImage({
  name,
  imageUrl,
}: {
  name: string;
  imageUrl: string | null;
}) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);

  if (imageUrl && failedImageUrl !== imageUrl) {
    return (
      <Image
        source={{ uri: imageUrl }}
        style={styles.profileImage}
        resizeMode="cover"
        accessibilityLabel={`${name} profile photo`}
        onError={() => setFailedImageUrl(imageUrl)}
      />
    );
  }

  return (
    <View style={styles.monogram}>
      <AppText variant="display" style={styles.monogramText}>
        {getMonogram(name)}
      </AppText>
    </View>
  );
}
export function PersonScreen() {
  const router = useRouter();
  const goBack = useGoBack('/(tabs)/rankings');

  const { slug, categoryId } = useLocalSearchParams<{
    slug: string;
    categoryId?: string;
  }>();

  const { colors } = useAppTheme();

  const [person, setPerson] = useState<PersonProfile | null>(null);
  const [statistics, setStatistics] = useState<PersonStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPerson = useCallback(async () => {
    try {
      if (!slug) {
        await Promise.resolve();
        throw new Error("Person slug is missing.");
      }

      const [profileResponse, statisticsResponse] = await Promise.all([
        peopleApi.getBySlug(slug),
        peopleApi.getStatistics(slug),
      ]);

      setError(null);
      setPerson(profileResponse.data);
      setStatistics(statisticsResponse.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load this personality.",
      );
    } finally {
      setLoading(false);
    }
  }, [slug]);

  const refreshPerson = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadPerson();
    } finally {
      setRefreshing(false);
    }
  }, [loadPerson]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadPerson();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadPerson]);

  if (loading) {
    return (
      <AppScreen>
        <View style={styles.statusContainer}>
          <ActivityIndicator size="large" color={colors.textPrimary} />
          <AppText variant="bodySmall" tone="muted">
            Loading personality...
          </AppText>
        </View>
      </AppScreen>
    );
  }

  if (error || !person || !statistics) {
    return (
      <AppScreen>
        <View style={styles.errorContainer}>
          <AppText variant="subheading">
            {error?.includes("404")
              ? "Person not found"
              : "Unable to load profile"}
          </AppText>

          <AppText variant="bodySmall" tone="secondary">
            {error ?? "This personality may no longer be available."}
          </AppText>

          <AppButton
            title="Try Again"
            size="small"
            onPress={() => {
              setLoading(true);
              setError(null);
              void loadPerson();
            }}
          />

          <AppButton
            title="Back to Rankings"
            variant="secondary"
            size="small"
            onPress={() => router.replace("/(tabs)/rankings")}
          />
        </View>
      </AppScreen>
    );
  }

  const activeCategory =
    statistics.categories.find((category) => category.slug === categoryId) ??
    statistics.categories[0];

  const rank = activeCategory?.rank ?? statistics.global.rank;
  const voteCount = activeCategory?.voteCount ?? statistics.global.voteCount;

  const rankLabel = activeCategory ? "CATEGORY RANK" : "GLOBAL RANK";
  const voteLabel = activeCategory ? "CATEGORY VOTES" : "GLOBAL VOTES";

  // const openVoting = () => {
  //   if (!activeCategory) {
  //     router.push("/(tabs)/rankings");
  //     return;
  //   }

  //   router.push({
  //     pathname: "/voting/[categoryId]",
  //     params: {
  //       categoryId: activeCategory.slug,
  //       pendingVotePersonSlug: person.slug,
  //     },
  //   });
  // };
  const openVoting = () => {
    if (!activeCategory) {
      router.push("/(tabs)/rankings");
      return;
    }

    router.push({
      pathname: "/voting/[categoryId]",
      params: {
        categoryId: activeCategory.slug,
        pendingVotePersonSlug: person.slug,
      },
    });
  };
  //   const openVoting = async () => {
  //   if (!activeCategory) {
  //     router.push("/(tabs)/rankings");
  //     return;
  //   }

  //   try {
  //     const token = await authService.getAccessToken();

  //     if (!token) {
  //       throw new Error("Your anonymous session is unavailable.");
  //     }

  //     const response = await votesApi.getMyVotes(token);

  //     const existingVote = response.data.find(
  //       (vote) => vote.category.id === activeCategory.id,
  //     );

  //     const votingRoute = {
  //       pathname: "/voting/[categoryId]" as const,
  //       params: {
  //         categoryId: activeCategory.slug,
  //         pendingVotePersonSlug: person.slug,
  //       },
  //     };

  //     if (existingVote && !existingVote.canChange) {
  //       const remaining = formatRemainingTime(
  //         existingVote.nextChangeAllowedAt,
  //       );
  //  router.push(votingRoute),
  //       // Alert.alert(
  //       //   `Already voted in ${activeCategory.name}`,
  //       //   `You have already selected ${existingVote.person.name} in this category.\n\nYou can change your vote in ${remaining}.\n\nYou can still explore other categories and vote there.`,
  //       //   [
  //       //     {
  //       //       text: "Stay Here",
  //       //       style: "cancel",
  //       //     },
  //       //     {
  //       //       text: "View Lock Details",
  //       //       onPress: () => router.push(votingRoute),
  //       //     },
  //       //     {
  //       //       text: "Explore Other Categories",
  //       //       onPress: () => router.push("/(tabs)/search"),
  //       //     },
  //       //   ],
  //       // );

  //       return;
  //     }

  //     router.push(votingRoute);
  //   } catch (err) {
  //     Alert.alert(
  //       "Unable to check voting status",
  //       err instanceof Error ? err.message : "Please try again.",
  //     );
  //   }
  // };
  return (
    <AppScreen refreshing={refreshing} onRefresh={() => void refreshPerson()}>
      <View style={styles.container}>
        {/* Top navigation */}
        <View style={styles.topBar}>
          <AppButton
            title={`← ${activeCategory?.name ?? "Rankings"}`}
            size="small"
            variant="secondary"
            onPress={() => goBack()}
          />

          <View
            style={[
              styles.countryPill,
              { backgroundColor: colors.surfaceMuted },
            ]}
          >
            <AppText variant="mono" tone="secondary">
              {activeCategory ? "PROFILE" : "GLOBAL PROFILE"}
            </AppText>
          </View>
        </View>

        {/* Editorial profile */}
        <AppCard variant="elevated" padding={24} style={styles.profileCard}>
          <PersonProfileImage name={person.name} imageUrl={person.imageUrl} />

          <View style={styles.categoryTags}>
            {person.categories.map((category) => (
              <Pressable
                key={category.id}
                onPress={() =>
                  router.push({
                    pathname: "/category/[slug]",
                    params: { slug: category.slug },
                  })
                }
                style={[
                  styles.categoryTag,
                  { backgroundColor: colors.surfaceMuted },
                ]}
              >
                <AppText variant="mono" tone="secondary">
                  {category.name.toUpperCase()}
                </AppText>
              </Pressable>
            ))}
          </View>

          <AppText variant="display" style={styles.personName}>
            {person.name}
          </AppText>

          {person.bio ? (
            <AppText variant="body" tone="secondary" style={styles.bio}>
              {person.bio}
            </AppText>
          ) : (
            <AppText variant="bodySmall" tone="muted" style={styles.bio}>
              We don&apos;t have a biography for this person yet.
            </AppText>
          )}
        </AppCard>

        {/* Ranking metrics */}
        <View style={styles.metricsGrid}>
          <AppCard variant="elevated" padding={17} style={styles.metricCard}>
            <AppText variant="mono" tone="muted">
              {rankLabel}
            </AppText>

            <AppText variant="display">
              {rank !== null && rank !== undefined ? `#${rank}` : "—"}
            </AppText>

            <AppText variant="caption" tone="muted">
              {activeCategory
                ? `in ${activeCategory.name}`
                : "Across all categories"}
            </AppText>
          </AppCard>

          <AppCard variant="elevated" padding={17} style={styles.metricCard}>
            <AppText variant="mono" tone="muted">
              {voteLabel}
            </AppText>

            <AppText variant="display" style={styles.voteNumber}>
              {compactNumber(voteCount)}
            </AppText>

            <AppText variant="caption" tone="muted">
              Community votes
            </AppText>
          </AppCard>
        </View>

        {/* Voting CTA */}
        <View style={styles.voteAction}>
          <AppButton
            title={
              activeCategory
                ? `Vote for ${person.name} →`
                : "Explore Rankings →"
            }
            fullWidth
            size="large"
            onPress={openVoting}
          />

          <AppText variant="mono" tone="muted" style={styles.lockNote}>
            You can change your vote in this category after 7 days.
          </AppText>
        </View>

        <View style={styles.footer}>
          {/* <AppBadge label="LIVE PROFILE" /> */}

          <Pressable onPress={() => router.push("/(tabs)/rankings")}>
            <AppText variant="caption" tone="muted">
              Explore more rankings →
            </AppText>
          </Pressable>
        </View>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 17,
    paddingBottom: 80,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  countryPill: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
  },
  profileCard: {
    borderRadius: 32,
    alignItems: "center",
    paddingVertical: 28,
    gap: 15,
  },
  monogram: {
    width: 112,
    height: 112,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  monogramText: {
    fontSize: 38,
  },
  profileImage: {
    width: 112,
    height: 112,
    borderRadius: 32,
  },
  categoryTags: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 7,
  },
  categoryTag: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  personName: {
    textAlign: "center",
    fontSize: 31,
  },
  bio: {
    textAlign: "center",
    lineHeight: 25,
  },
  metricsGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  metricCard: {
    width: "48.5%",
    minHeight: 145,
    justifyContent: "space-between",
    borderRadius: 26,
  },
  voteNumber: {
    fontSize: 31,
  },
  voteAction: {
    gap: 11,
  },
  lockNote: {
    textAlign: "center",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statusContainer: {
    flex: 1,
    minHeight: 250,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  errorContainer: {
    flex: 1,
    minHeight: 300,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
  },
});
