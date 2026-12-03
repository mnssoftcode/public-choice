import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { AppScreen } from '../../components/ui/AppScreen';
import { AppText } from '../../components/ui/AppText';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppAvatar } from '../../components/ui/AppAvatar';
import { AppBadge } from '../../components/ui/AppBadge';
import { EmptyState } from '../../components/ui/EmptyState';

import {
  peopleApi,
  type PersonWithCategories,
} from '../../services/api/people';
import type { Pagination } from '../../services/api/categories';

import { useAppTheme } from '../../theme/ThemeProvider';

const PAGE_SIZE = 30;

export function RankingsScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();

  const [people, setPeople] = useState<PersonWithCategories[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestId = useRef(0);

  const loadRankings = useCallback(
    async (page = 1, append = false, isRefresh = false) => {
      const currentRequest = ++requestId.current;

      if (append) {
        setLoadingMore(true);
      } else if (!isRefresh) {
        setLoading(true);
      }

      setError(null);

      try {
        const response = await peopleApi.getGlobalLeaderboard({
          page,
          limit: PAGE_SIZE,
        });

        if (currentRequest !== requestId.current) return;

        setPeople((current) =>
          append ? [...current, ...response.data] : response.data,
        );

        setPagination(response.pagination);
      } catch (loadError) {
        if (currentRequest !== requestId.current) return;

        setError(
          loadError instanceof Error
            ? loadError.message
            : 'Unable to load global rankings.',
        );
      } finally {
        if (currentRequest === requestId.current) {
          setLoading(false);
          setRefreshing(false);
          setLoadingMore(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadRankings();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadRankings]);

  const refreshRankings = () => {
    setRefreshing(true);
    void loadRankings(1, false, true);
  };

  const loadMore = () => {
    if (
      !pagination ||
      pagination.page >= pagination.totalPages ||
      loadingMore
    ) {
      return;
    }

    void loadRankings(pagination.page + 1, true);
  };

  const openPerson = (person: PersonWithCategories) => {
    router.push({
      pathname: '/person/[slug]',
      params: {
        slug: person.slug,
        ...(person.categories[0]?.slug
          ? { categoryId: person.categories[0].slug }
          : {}),
      },
    });
  };

  const totalPeople = pagination?.total ?? people.length;

  if (loading && people.length === 0) {
    return (
      <AppScreen>
        <View style={styles.statusContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <AppText variant="bodySmall" tone="muted">
            Loading global leaderboard...
          </AppText>
        </View>
      </AppScreen>
    );
  }

  if (error && people.length === 0) {
    return (
      <AppScreen>
        <EmptyState
          title="Leaderboard unavailable"
          description={error}
          actionLabel="Try Again"
          onAction={() => void loadRankings()}
        />
      </AppScreen>
    );
  }

  return (
    <AppScreen
      refreshing={refreshing}
      onRefresh={refreshRankings}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.heading}>
            <AppText variant="mono" tone="muted">
              WORLDWIDE INDEX
            </AppText>

            <AppText variant="display">
              Global Rankings
            </AppText>

            <AppText variant="bodySmall" tone="secondary">
              The world&apos;s most chosen personalities.
            </AppText>
          </View>

          <AppBadge label="LIVE" />
        </View>

        <AppCard
          variant="muted"
          padding={18}
          style={styles.statsCard}
        >
          <AppText variant="mono" tone="muted">
            People in the Rankings
          </AppText>

          <AppText variant="display" style={styles.totalNumber}>
            {totalPeople.toLocaleString()}
          </AppText>

          <AppText variant="caption" tone="secondary">
            Ranked by community votes
          </AppText>
        </AppCard>

        <View style={styles.resultsHeader}>
          <AppText variant="subheading">
            Global Leaderboard
          </AppText>

          <AppText variant="mono" tone="muted">
            {people.length.toLocaleString()} SHOWN
          </AppText>
        </View>

        {error ? (
          <AppText variant="caption" tone="muted">
            {error}
          </AppText>
        ) : null}

        {loading && people.length > 0 ? (
          <ActivityIndicator
            color={colors.primary}
            style={styles.inlineLoader}
          />
        ) : null}

        {people.length > 0 ? (
          <View style={styles.peopleList}>
            {people.map((person, index) => {
              const rank =
                person.rank ??
                ((pagination?.page ?? 1) - 1) * PAGE_SIZE + index + 1;

              return (
                <Pressable
                  key={person.id}
                  onPress={() => openPerson(person)}
                  style={[
                    styles.personRow,
                    { backgroundColor: colors.surfaceElevated },
                  ]}
                >
                  <View style={styles.rankContainer}>
                    <AppText
                      variant="monoMedium"
                      style={styles.rankNumber}
                    >
                      {String(rank).padStart(2, '0')}
                    </AppText>
                  </View>

                  <AppAvatar
                    name={person.name}
                    imageUrl={person.imageUrl}
                    size={48}
                  />

                  <View style={styles.personInfo}>
                    <AppText
                      variant="bodyMedium"
                      numberOfLines={1}
                    >
                      {person.name}
                    </AppText>

                    <AppText
                      variant="caption"
                      tone="muted"
                      numberOfLines={1}
                    >
                      {person.categories
                        .slice(0, 2)
                        .map((category) => category.name)
                        .join(' · ') || 'Global'}
                    </AppText>
                  </View>

                  <View style={styles.voteStats}>
                    <AppText variant="monoMedium">
                      {(person.voteCount ?? 0).toLocaleString()}
                    </AppText>

                    <AppText variant="caption" tone="muted">
                      votes
                    </AppText>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <EmptyState
            title="No rankings available"
            description="Global rankings will appear when personalities receive votes."
          />
        )}

        {pagination && pagination.page < pagination.totalPages ? (
          <AppButton
            title={loadingMore ? 'Loading...' : 'Load More'}
            variant="secondary"
            fullWidth
            disabled={loadingMore}
            onPress={loadMore}
          />
        ) : null}

        <AppText
          variant="caption"
          tone="muted"
          style={styles.footer}
        >
          Rankings reflect recorded community votes.
        </AppText>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 20,
    paddingBottom: 80,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  heading: {
    flex: 1,
    gap: 5,
  },
  statsCard: {
    borderRadius: 26,
    gap: 6,
  },
  totalNumber: {
    fontSize: 38,
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  peopleList: {
    gap: 10,
  },
  personRow: {
    minHeight: 78,
    borderRadius: 22,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rankContainer: {
    width: 28,
    alignItems: 'center',
  },
  rankNumber: {
    fontSize: 13,
  },
  personInfo: {
    flex: 1,
    gap: 5,
    minWidth: 0,
  },
  voteStats: {
    alignItems: 'flex-end',
    gap: 3,
  },
  statusContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  inlineLoader: {
    marginVertical: 8,
  },
  footer: {
    textAlign: 'center',
    paddingVertical: 10,
  },
});
