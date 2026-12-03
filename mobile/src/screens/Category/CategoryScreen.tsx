import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  View,
  StyleSheet,
  Pressable,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@react-native-vector-icons/ionicons';

import { AppScreen } from '../../components/ui/AppScreen';
import { AppText } from '../../components/ui/AppText';
import { AppButton } from '../../components/ui/AppButton';
import { AppAvatar } from '../../components/ui/AppAvatar';
import { AppBadge } from '../../components/ui/AppBadge';
import { AppCard } from '../../components/ui/AppCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { PersonRow } from '../../components/domain/PersonRow';

import { useAppTheme } from '../../theme/ThemeProvider';
import {
  categoriesApi,
  type Category,
  type CategoryLeaderboardResponse,
} from '../../services/api/categories';

export function CategoryScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { colors } = useAppTheme();

  const [category, setCategory] = useState<Category | null>(null);
  const [leaderboard, setLeaderboard] =
    useState<CategoryLeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCategory = useCallback(async () => {
    try {
      if (!slug) {
        await Promise.resolve();
        throw new Error('Category slug is missing.');
      }

      const [categoryResponse, leaderboardResponse] = await Promise.all([
        categoriesApi.getBySlug(slug),
        categoriesApi.getLeaderboard(slug, {
          page: 1,
          limit: 100,
        }),
      ]);

      setError(null);
      setCategory(categoryResponse.data);
      setLeaderboard(leaderboardResponse);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load this category.',
      );
    } finally {
      setLoading(false);
    }
  }, [slug]);

  const refreshCategory = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadCategory();
    } finally {
      setRefreshing(false);
    }
  }, [loadCategory]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadCategory();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadCategory]);

  const openPerson = (personSlug: string) => {
    router.push({
      pathname: '/person/[slug]',
      params: {
        slug: personSlug,
        categoryId: slug,
      },
    });
  };

  if (loading) {
    return (
      <AppScreen>
        <View style={styles.statusContainer}>
          <ActivityIndicator size="large" color={colors.textPrimary} />
          <AppText variant="bodySmall" tone="muted">
            Loading leaderboard...
          </AppText>
        </View>
      </AppScreen>
    );
  }

  if (error || !category || !leaderboard) {
    return (
      <AppScreen>
        <View style={styles.errorContainer}>
          <Ionicons
            name="cloud-offline-outline"
            size={30}
            color={colors.textMuted}
          />
          <AppText variant="subheading">
            {error?.includes('404') ? 'Board not found' : 'Unable to load board'}
          </AppText>
          <AppText variant="bodySmall" tone="secondary">
            {error ?? 'This category may no longer be available.'}
          </AppText>

          <AppButton
            title="Try Again"
            size="small"
            onPress={() => {
              setLoading(true);
              setError(null);
              void loadCategory();
            }}
          />
          <AppButton
            title="Back to Boards"
            variant="secondary"
            size="small"
            onPress={() => router.replace('/(tabs)/rankings')}
          />
        </View>
      </AppScreen>
    );
  }

  const people = leaderboard.data;
  const topVotes = people[0]?.voteCount ?? 0;
  const topThree = people.slice(0, 3);
  const remainingPeople = people.slice(3);

  const podiumEntries = [
    { person: people[1] ?? null, position: 2 as const },
    { person: people[0] ?? null, position: 1 as const },
    { person: people[2] ?? null, position: 3 as const },
  ];

  return (
    <AppScreen
      refreshing={refreshing}
      onRefresh={() => void refreshCategory()}
    >
      <View style={styles.container}>
        {/* Top actions */}
        <View style={styles.topActions}>
          <AppButton
            title="← Boards"
            variant="secondary"
            size="small"
            onPress={() => router.replace('/(tabs)/rankings')}
          />

          <AppButton
            title="+ Suggest Person"
            variant="secondary"
            size="small"
            onPress={() => router.push('/(tabs)/propose')}
          />
        </View>

        {/* Category heading */}
        <View style={styles.heading}>
          <View style={styles.eyebrow}>
            <AppText variant="mono" tone="muted">
              PUBLIC CHOICE BOARD
            </AppText>

            {category.isFeatured ? (
              <AppBadge label="FEATURED" />
            ) : null}
          </View>

          <AppText variant="display">
            Global {category.name}
          </AppText>

          {category.description ? (
            <AppText variant="bodySmall" tone="secondary">
              {category.description}
            </AppText>
          ) : null}

          <View style={styles.metaRow}>
            <AppBadge label="LIVE DATA" />
            <AppText variant="mono" tone="muted">
              {leaderboard.pagination.total} personalities
            </AppText>
          </View>
        </View>

        {/* Voting information */}
        <AppCard variant="muted" padding={17} style={styles.ballotCard}>
          <View style={styles.ballotContent}>
            <AppText variant="mono" tone="muted">
              YOUR BALLOT
            </AppText>

            <AppText variant="bodyMedium">
              Explore a personality to view their profile and voting options.
            </AppText>
          </View>

          <AppBadge label="ACCOUNT SETUP NEXT" />
        </AppCard>

        {/* Top three podium */}
        {topThree.length > 0 ? (
          <View style={styles.podiumSection}>
            <SectionHeader
              title="Top 3"
              subtitle="Leading personalities"
            />

            <View
              style={[
                styles.podiumCard,
                { backgroundColor: colors.surfaceMuted },
              ]}
            >
              <View style={styles.podium}>
                {podiumEntries.map(({ person, position }) => {
                  if (!person) {
                    return (
                      <View
                        key={`empty-${position}`}
                        style={styles.podiumItem}
                      />
                    );
                  }

                  const isFirst = position === 1;

                  const blockColor = isFirst
                    ? colors.primary
                    : position === 2
                      ? colors.podiumSilver
                      : colors.podiumBronze;

                  return (
                    <Pressable
                      key={person.id}
                      onPress={() => openPerson(person.slug)}
                      style={styles.podiumItem}
                    >
                      <View style={styles.podiumIdentity}>
                        {isFirst ? (
                          <Ionicons
                            name="trophy"
                            size={23}
                            color={colors.trophy}
                          />
                        ) : (
                          <View style={styles.podiumSpacer} />
                        )}

                        <AppAvatar
                          name={person.name}
                          imageUrl={person.imageUrl}
                          size={isFirst ? 70 : 58}
                        />

                        <AppText
                          variant="bodyMedium"
                          numberOfLines={1}
                          style={styles.podiumName}
                        >
                          {person.name}
                        </AppText>

                        <AppText
                          variant="caption"
                          tone="muted"
                          style={styles.podiumVotes}
                        >
                          {person.voteCount.toLocaleString()} votes
                        </AppText>
                      </View>

                      <View
                        style={[
                          styles.podiumBlock,
                          isFirst
                            ? styles.firstPlaceBlock
                            : position === 2
                              ? styles.secondPlaceBlock
                              : styles.thirdPlaceBlock,
                          { backgroundColor: blockColor },
                        ]}
                      >
                        <AppText
                          variant="display"
                          style={[
                            styles.podiumRank,
                            {
                              color: isFirst
                                ? colors.onPrimary
                                : colors.podiumRankText,
                            },
                          ]}
                        >
                          {position}
                        </AppText>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        ) : null}

        {/* Remaining leaderboard */}
        <View style={styles.leaderboard}>
          <SectionHeader
            title="Global Leaderboard"
            subtitle={`${leaderboard.pagination.total} ranked`}
          />

          {remainingPeople.length > 0 ? (
            <>
              <View style={styles.legend}>
                <AppText variant="caption" tone="muted">
                  RANK
                </AppText>
                <AppText variant="caption" tone="muted">
                  VOTE SHARE
                </AppText>
              </View>

              <View style={styles.peopleList}>
                {remainingPeople.map((person) => (
                  <PersonRow
                    key={person.id}
                    rank={person.rank}
                    name={person.name}
                    imageUrl={person.imageUrl}
                    voteCount={person.voteCount}
                    voteShare={
                      topVotes > 0
                        ? Math.round((person.voteCount / topVotes) * 100)
                        : 0
                    }
                    onPress={() => openPerson(person.slug)}
                  />
                ))}
              </View>
            </>
          ) : people.length === 0 ? (
            <EmptyState
              title="No ranked personalities yet"
              description={`Be the first to nominate someone for ${category.name}.`}
              actionLabel="Nominate Personality"
              onAction={() => router.push('/(tabs)/propose')}
            />
          ) : (
            <AppText variant="bodySmall" tone="muted">
              These are the first personalities on this board.
            </AppText>
          )}
        </View>

        {/* Nomination callout */}
        <Pressable
          onPress={() => router.push('/(tabs)/propose')}
          style={[
            styles.callout,
            { backgroundColor: colors.surfaceMuted },
          ]}
        >
          <AppText variant="subheading">
            Missing someone?
          </AppText>
          <AppText variant="bodySmall" tone="secondary">
            Nominate a personality for community support.
          </AppText>
          <AppText variant="bodyMedium">
            + Nominate Personality →
          </AppText>
        </Pressable>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 21,
    paddingBottom: 80,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  heading: {
    gap: 9,
  },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  ballotCard: {
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  ballotContent: {
    flex: 1,
    gap: 5,
  },
  leaderboard: {
    gap: 13,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  peopleList: {
    gap: 11,
  },
  podiumSection: {
    gap: 13,
  },
  podiumCard: {
    padding: 13,
    borderRadius: 27,
  },
  podium: {
    minHeight: 290,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  podiumItem: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
  },
  podiumIdentity: {
    width: '100%',
    alignItems: 'center',
    gap: 5,
  },
  podiumSpacer: {
    height: 23,
  },
  podiumName: {
    width: '100%',
    textAlign: 'center',
    fontSize: 12,
  },
  podiumVotes: {
    textAlign: 'center',
    fontSize: 10,
  },
  podiumBlock: {
    width: '100%',
    marginTop: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
  },
  firstPlaceBlock: {
    height: 130,
  },
  secondPlaceBlock: {
    height: 100,
  },
  thirdPlaceBlock: {
    height: 84,
  },
  podiumRank: {
    fontSize: 42,
    fontWeight: '700',
  },
  callout: {
    padding: 19,
    borderRadius: 27,
    gap: 8,
  },
  statusContainer: {
    flex: 1,
    minHeight: 250,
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