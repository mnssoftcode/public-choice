import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@react-native-vector-icons/ionicons';

import { useAppTheme } from '../../theme/ThemeProvider';
import { AppScreen } from '../../components/ui/AppScreen';
import { AppText } from '../../components/ui/AppText';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppAvatar } from '../../components/ui/AppAvatar';
import { AppChip } from '../../components/ui/AppChip';
import { AppBadge } from '../../components/ui/AppBadge';
import { AppProgressBar } from '../../components/ui/AppProgressBar';

import {
  categoriesApi,
  type Category,
  type CategoryLeaderboardPerson,
} from '../../services/api/categories';

import {
  peopleApi,
  type PersonWithCategories,
} from '../../services/api/people';
import { authService } from '../../services/auth/authService';
import { votesApi } from '../../services/api/votes';
import { proposalsApi, type Proposal } from '../../services/api/proposals';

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
  const [openProposals, setOpenProposals] = useState<Proposal[]>([]);
  const [activeVoteCount, setActiveVoteCount] = useState(0);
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

      // These account-specific sections are helpful but should never prevent
      // the public Home content from loading if an optional request fails.
      try {
        const token = await authService.getAccessToken();
        if (token) {
          const [proposalResult, votesResult] = await Promise.allSettled([
            proposalsApi.getAll(token, { page: 1, limit: 20 }),
            votesApi.getMyVotes(token),
          ]);

          if (proposalResult.status === 'fulfilled') {
            setOpenProposals(
              proposalResult.value.data.filter((proposal) => proposal.status === 'OPEN'),
            );
          }

          if (votesResult.status === 'fulfilled') {
            setActiveVoteCount(votesResult.value.total);
          }
        }
      } catch {
        // Keep the public Home feed usable when account data is unavailable.
      }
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
            <AppText variant="caption" tone="muted">
              COMMUNITY-POWERED RANKINGS
            </AppText>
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
            <AppText variant="bodySmall">Your account</AppText>
          </Pressable>
        </View>

        {/* Welcome and explain the three main actions. */}
        <AppCard variant="muted" padding={18} style={styles.welcomeCard}>
          <AppText variant="title">Your Voice. Your Choice.</AppText>
          <AppText variant="bodySmall" tone="secondary">
            Discover people, explore categories, and help shape community rankings through your votes.
          </AppText>

          <View style={styles.welcomeActions}>
            <View style={styles.welcomeAction}>
              <Ionicons name="person-add-outline" size={19} color={colors.textPrimary} />
              <View style={styles.welcomeActionCopy}>
                <AppText variant="bodyMedium">Suggest people</AppText>
                <AppText variant="caption" tone="secondary">
                  Introduce someone who deserves to be included.
                </AppText>
              </View>
            </View>
            <View style={styles.welcomeAction}>
              <Ionicons name="people-outline" size={19} color={colors.textPrimary} />
              <View style={styles.welcomeActionCopy}>
                <AppText variant="bodyMedium">Support suggestions</AppText>
                <AppText variant="caption" tone="secondary">
                  Help the community discover new people and categories.
                </AppText>
              </View>
            </View>
            <View style={styles.welcomeAction}>
              <Ionicons name="checkmark-circle-outline" size={19} color={colors.textPrimary} />
              <View style={styles.welcomeActionCopy}>
                <AppText variant="bodyMedium">Cast your vote</AppText>
                <AppText variant="caption" tone="secondary">
                  Choose who you support in each category.
                </AppText>
              </View>
            </View>
          </View>

          <AppButton
            title="Suggest a Person or Category"
            size="small"
            variant="outline"
            onPress={() => router.push('/(tabs)/propose')}
          />
        </AppCard>

        {/* Quick access to the main directories and voting activity. */}
        <View style={styles.quickActions}>
          <Pressable
            onPress={() => router.push('/categories')}
            style={[styles.quickAction, { backgroundColor: colors.surfaceElevated }]}
          >
            <Ionicons name="grid-outline" size={20} color={colors.textPrimary} />
            <AppText variant="caption">All Categories</AppText>
          </Pressable>
          <Pressable
            onPress={() => router.push('/people')}
            style={[styles.quickAction, { backgroundColor: colors.surfaceElevated }]}
          >
            <Ionicons name="people-outline" size={20} color={colors.textPrimary} />
            <AppText variant="caption">All People</AppText>
          </Pressable>
          <Pressable
            onPress={() => router.push('/votes')}
            style={[styles.quickAction, { backgroundColor: colors.surfaceElevated }]}
          >
            <Ionicons name="time-outline" size={20} color={colors.textPrimary} />
            <AppText variant="caption">My Votes</AppText>
            {activeVoteCount > 0 ? (
              <AppBadge label={String(activeVoteCount)} />
            ) : null}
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
                FEATURED CATEGORY
              </AppText>
            </View>

            <AppText variant="mono" tone="muted">
              COMMUNITY VOTES
            </AppText>
          </View>

          <View style={styles.featuredHeading}>
            <AppText variant="title">
              {featuredCategory ? featuredCategory.name : 'Community Rankings'}
            </AppText>

            <AppText variant="bodySmall" tone="secondary">
              {featuredCategory?.description ??
                'Explore people ranked by votes from the Public Choice community.'}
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
              No people have received votes in this category yet.
            </AppText>
          )}

          <AppButton
            title={
              featuredCategory
                ? `Explore ${featuredCategory.name} →`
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

            <Pressable onPress={() => router.push('/categories')}>
              <AppText variant="bodyMedium">
                See all ({totalCategories}) →
              </AppText>
            </Pressable>
          </View>

          {categories.length > 0 ? (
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
          ) : (
            <AppText variant="bodySmall" tone="muted">
              No categories are available yet.
            </AppText>
          )}
        </View>

        {/* Trending personalities */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText variant="subheading">Most-voted People</AppText>
            <Pressable onPress={() => router.push('/people')}>
              <AppText variant="bodyMedium">See all ({totalPeople.toLocaleString()}) →</AppText>
            </Pressable>
          </View>

          {trendingPeople.length > 0 ? (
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
                      {person.categories[0]?.name ?? 'No category yet'}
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
          ) : (
            <AppText variant="bodySmall" tone="muted">
              No votes have been cast yet. People will appear here as the community votes.
            </AppText>
          )}
        </View>

        {/* Active community suggestions */}
        <AppCard variant="muted" padding={18} style={styles.proposalCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.proposalHeading}>
              <AppText variant="subheading">Support Suggestions</AppText>
              <AppText variant="caption" tone="secondary">
                Help new people and categories reach the community support needed to be added.
              </AppText>
            </View>
            <Pressable onPress={() => router.push('/(tabs)/propose')}>
              <AppText variant="bodyMedium">See all →</AppText>
            </Pressable>
          </View>

          {openProposals.length > 0 ? (
            <View style={styles.proposalList}>
              {openProposals.slice(0, 3).map((proposal) => (
                <View
                  key={proposal.id}
                  style={[styles.proposalPreview, { backgroundColor: colors.inset }]}
                >
                  <View style={styles.proposalPreviewTop}>
                    <AppText variant="bodyMedium" numberOfLines={1} style={styles.personName}>
                      {proposal.title}
                    </AppText>
                    <AppBadge label={proposal.type === 'PERSON' ? 'PERSON' : 'CATEGORY'} />
                  </View>
                  {proposal.type === 'PERSON' && proposal.targetCategory ? (
                    <AppText variant="caption" tone="muted">{proposal.targetCategory.name}</AppText>
                  ) : null}
                  <View style={styles.proposalProgressText}>
                    <AppText variant="caption" tone="secondary">Community support</AppText>
                    <AppText variant="caption" tone="muted">{proposal.supportCount} / {proposal.threshold}</AppText>
                  </View>
                  <AppProgressBar progress={proposal.threshold > 0 ? (proposal.supportCount / proposal.threshold) * 100 : 0} height={6} />
                </View>
              ))}
            </View>
          ) : (
            <AppText variant="bodySmall" tone="secondary">
              There are no open suggestions to support right now. You can be the first to suggest someone.
            </AppText>
          )}

          <AppButton
            title="Suggest a Person or Category"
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
  welcomeCard: {
    borderRadius: 27,
    gap: 13,
  },
  welcomeActions: {
    gap: 12,
    marginTop: 2,
  },
  welcomeAction: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
  },
  welcomeActionCopy: {
    flex: 1,
    gap: 2,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 9,
  },
  quickAction: {
    flex: 1,
    minHeight: 88,
    borderRadius: 19,
    padding: 11,
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 7,
  },
  proposalHeading: {
    flex: 1,
    gap: 3,
  },
  proposalList: {
    gap: 12,
  },
  proposalPreview: {
    gap: 7,
    padding: 12,
    borderRadius: 17,
  },
  proposalPreviewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  proposalProgressText: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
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
