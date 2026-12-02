import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { useAppTheme } from '../../theme/ThemeProvider';
import { AppScreen } from '../../components/ui/AppScreen';
import { AppText } from '../../components/ui/AppText';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppAvatar } from '../../components/ui/AppAvatar';
import { AppChip } from '../../components/ui/AppChip';
import { AppBadge } from '../../components/ui/AppBadge';

import {
  categoriesApi,
  type Category,
  type CategoryLeaderboardPerson,
} from '../../services/api/categories';

import {
  peopleApi,
  type PersonWithCategories,
} from '../../services/api/people';

export function HomeScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();

  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredCategory, setFeaturedCategory] = useState<Category | null>(
    null,
  );
  const [featuredLeaders, setFeaturedLeaders] = useState<
    CategoryLeaderboardPerson[]
  >([]);
  const [trendingPeople, setTrendingPeople] = useState<
    PersonWithCategories[]
  >([]);

  const [totalPeople, setTotalPeople] = useState(0);
  const [totalCategories, setTotalCategories] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHome = useCallback(async () => {
    try {
      const [categoryResponse, featuredResponse, globalResponse] =
        await Promise.all([
          categoriesApi.getAll({
            page: 1,
            limit: 20,
          }),
          categoriesApi.getFeatured(6),
          peopleApi.getGlobalLeaderboard({
            page: 1,
            limit: 5,
          }),
        ]);

      const selectedFeatured = featuredResponse.data[0] ?? null;

      let leaders: CategoryLeaderboardPerson[] = [];

      if (selectedFeatured) {
        const leaderboardResponse = await categoriesApi.getLeaderboard(
          selectedFeatured.slug,
          {
            page: 1,
            limit: 3,
          },
        );

        leaders = leaderboardResponse.data;
      }

      setError(null);
      setCategories(categoryResponse.data);
      setTotalCategories(categoryResponse.pagination.total);
      setFeaturedCategory(selectedFeatured);
      setFeaturedLeaders(leaders);

      setTrendingPeople(globalResponse.data);
      setTotalPeople(globalResponse.pagination.total);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load the home feed. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshHome = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadHome();
    } finally {
      setRefreshing(false);
    }
  }, [loadHome]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadHome();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadHome]);

  const openCategory = (slug: string) => {
    router.push({
      pathname: '/category/[slug]',
      params: { slug },
    });
  };

  const openPerson = (slug: string, categorySlug?: string) => {
    router.push({
      pathname: '/person/[slug]',
      params: {
        slug,
        ...(categorySlug ? { categoryId: categorySlug } : {}),
      },
    });
  };

  if (loading) {
    return (
      <AppScreen>
        <View style={styles.statusContainer}>
          <ActivityIndicator size="large" color={colors.textPrimary} />
          <AppText variant="bodySmall" tone="muted">
            Loading Public Choice...
          </AppText>
        </View>
      </AppScreen>
    );
  }

  if (error) {
    return (
      <AppScreen>
        <View style={styles.errorContainer}>
          <AppText variant="subheading">
            Home feed unavailable
          </AppText>

          <AppText variant="bodySmall" tone="secondary">
            {error}
          </AppText>

          <AppButton
            title="Try Again"
            onPress={() => {
              setLoading(true);
              setError(null);
              void loadHome();
            }}
          />
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen refreshing={refreshing} onRefresh={() => void refreshHome()}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTitle}>
            <View style={styles.eyebrow}>
              <View
                style={[
                  styles.liveDot,
                  { backgroundColor: colors.textMuted },
                ]}
              />
              <AppText variant="mono" tone="muted">
                LIVE INDEX
              </AppText>
              <AppBadge label="LIVE" />
            </View>

            <AppText variant="display">Public Choice</AppText>
          </View>

          <Pressable
            onPress={() => router.push('/(tabs)/identity')}
            style={[
              styles.identityPill,
              { backgroundColor: colors.surfaceElevated },
            ]}
          >
            <View
              style={[
                styles.liveDot,
                { backgroundColor: colors.textMuted },
              ]}
            />
            <AppText variant="mono">Anon ID</AppText>
          </Pressable>
        </View>

        {/* Live statistics Bento */}
        <View style={styles.statsRow}>
          <Pressable
            onPress={() => router.push('/(tabs)/rankings')}
            style={[
              styles.statTile,
              styles.ballotsTile,
              { backgroundColor: colors.surfaceElevated },
            ]}
          >
            <AppText variant="mono" tone="muted">
              PEOPLE INDEXED
            </AppText>

            <AppText variant="display" style={styles.statNumber}>
              {totalPeople.toLocaleString()}
            </AppText>

            <AppText variant="bodyMedium" tone="secondary">
              Global rankings →
            </AppText>
          </Pressable>

          <Pressable
            onPress={() => router.push('/(tabs)/rankings')}
            style={[
              styles.statTile,
              styles.proposalsTile,
              { backgroundColor: colors.primary },
            ]}
          >
            <AppText
              variant="mono"
              style={{ color: colors.onPrimary }}
            >
              ACTIVE BOARDS
            </AppText>

            <AppText
              variant="display"
              style={{ color: colors.onPrimary }}
            >
              {totalCategories}
            </AppText>

            <AppText
              variant="bodyMedium"
              style={{ color: colors.onPrimary }}
            >
              Explore →
            </AppText>
          </Pressable>
        </View>

        {/* Featured ranking board */}
        <AppCard
          variant="elevated"
          padding={20}
          style={styles.featuredCard}
        >
          <View style={styles.featuredMeta}>
            <View
              style={[
                styles.featuredLabel,
                { backgroundColor: colors.surfaceMuted },
              ]}
            >
              <AppText variant="monoMedium">
                FEATURED BOARD
              </AppText>
            </View>

            <AppText variant="mono" tone="muted">
              LIVE LEADERBOARD
            </AppText>
          </View>

          <View style={styles.featuredHeading}>
            <AppText variant="title">
              {featuredCategory
                ? `Global ${featuredCategory.name}`
                : 'Global Leaderboard'}
            </AppText>

            <AppText variant="bodySmall" tone="secondary">
              {featuredCategory?.description ??
                'Explore global personalities ranked by community votes.'}
            </AppText>
          </View>

          {featuredLeaders.length > 0 ? (
            <View style={styles.leaders}>
              {featuredLeaders.map((person) => (
                <Pressable
                  key={person.id}
                  onPress={() =>
                    openPerson(person.slug, featuredCategory?.slug)
                  }
                  style={[
                    styles.leaderRow,
                    { backgroundColor: colors.surfaceMuted },
                  ]}
                >
                  <AppText variant="monoMedium" style={styles.rank}>
                    {String(person.rank).padStart(2, '0')}
                  </AppText>

                  <View
                    style={[
                      styles.monogram,
                      { backgroundColor: colors.primary },
                    ]}
                  >
                    <AppText
                      variant="caption"
                      style={{ color: colors.onPrimary }}
                    >
                      {person.name
                        .split(' ')
                        .map((part) => part[0])
                        .join('')
                        .slice(0, 2)}
                    </AppText>
                  </View>

                  <AppText
                    variant="bodyMedium"
                    numberOfLines={1}
                    style={styles.personName}
                  >
                    {person.name}
                  </AppText>

                  <View style={styles.voteStats}>
                    <AppText variant="mono">
                      {person.voteCount.toLocaleString()}
                    </AppText>
                    <AppText variant="caption" tone="muted">
                      votes
                    </AppText>
                  </View>
                </Pressable>
              ))}
            </View>
          ) : (
            <AppText variant="bodySmall" tone="muted">
              No ranked personalities are available in this board yet.
            </AppText>
          )}

          <AppButton
            title={
              featuredCategory
                ? `Open ${featuredCategory.name} Board →`
                : 'Explore Rankings →'
            }
            fullWidth
            onPress={() =>
              featuredCategory
                ? openCategory(featuredCategory.slug)
                : router.push('/(tabs)/rankings')
            }
          />
        </AppCard>

        {/* Categories */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText variant="subheading">Categories</AppText>

            <Pressable onPress={() => router.push('/(tabs)/rankings')}>
              <AppText variant="bodyMedium">
                All ({totalCategories}) →
              </AppText>
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          >
            {categories.map((category) => (
              <AppChip
                key={category.id}
                label={category.name}
                onPress={() => openCategory(category.slug)}
              />
            ))}
          </ScrollView>
        </View>

        {/* Trending personalities */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText variant="subheading">
              Trending Worldwide
            </AppText>

            <AppText variant="mono" tone="muted">
              GLOBAL RANK
            </AppText>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          >
            {trendingPeople.map((person) => (
              <Pressable
                key={person.id}
                onPress={() =>
                  openPerson(person.slug, person.categories[0]?.slug)
                }
              >
                <AppCard padding={14} style={styles.trendingCard}>
                  <View style={styles.trendingTop}>
                    <AppAvatar name={person.name} imageUrl={person.imageUrl} size={40} />

                    <AppText variant="mono" tone="muted">
                      {person.rank ? `#${person.rank}` : '—'}
                    </AppText>
                  </View>

                  <AppText variant="bodyMedium" numberOfLines={1}>
                    {person.name}
                  </AppText>

                  <AppText
                    variant="caption"
                    tone="muted"
                    numberOfLines={1}
                  >
                    {person.categories[0]?.name ?? 'Global'}
                  </AppText>

                  <AppText
                    variant="monoMedium"
                    style={styles.trendingVotes}
                  >
                    {(person.voteCount ?? 0).toLocaleString()}
                  </AppText>
                </AppCard>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Community proposals */}
        <AppCard
          variant="muted"
          padding={18}
          style={styles.proposalCard}
        >
          <View style={styles.sectionHeader}>
            <AppText variant="subheading">
              Community Proposals
            </AppText>
            <AppBadge label="COMING SOON" />
          </View>

          <AppText variant="bodySmall" tone="secondary">
            Proposal data and community support are not connected to
            the backend yet. This section will show live proposals
            when those endpoints are available.
          </AppText>

          <AppButton
            title="Open Proposals →"
            variant="secondary"
            fullWidth
            onPress={() => router.push('/(tabs)/propose')}
          />
        </AppCard>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 22,
    paddingBottom: 80,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerTitle: {
    flex: 1,
    gap: 5,
  },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  identityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 999,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statTile: {
    minHeight: 148,
    padding: 16,
    borderRadius: 27,
    justifyContent: 'space-between',
  },
  ballotsTile: {
    flex: 7,
  },
  proposalsTile: {
    flex: 5,
  },
  statNumber: {
    fontSize: 36,
  },
  featuredCard: {
    borderRadius: 30,
    gap: 17,
  },
  featuredMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  featuredLabel: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  featuredHeading: {
    gap: 4,
  },
  leaders: {
    gap: 9,
  },
  leaderRow: {
    minHeight: 66,
    borderRadius: 22,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rank: {
    width: 27,
    textAlign: 'center',
  },
  monogram: {
    width: 38,
    height: 38,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  personName: {
    flex: 1,
    minWidth: 0,
  },
  voteStats: {
    alignItems: 'flex-end',
    gap: 3,
  },
  section: {
    gap: 13,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  horizontalList: {
    gap: 10,
    paddingRight: 5,
  },
  trendingCard: {
    width: 150,
    minHeight: 148,
    borderRadius: 24,
    gap: 5,
  },
  trendingTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  trendingVotes: {
    marginTop: 7,
  },
  proposalCard: {
    borderRadius: 28,
    gap: 14,
  },
  statusContainer: {
    flex: 1,
    minHeight: 300,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  errorContainer: {
    flex: 1,
    minHeight: 300,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
});
