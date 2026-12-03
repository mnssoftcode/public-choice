import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@react-native-vector-icons/ionicons';

import { AppScreen } from '../../components/ui/AppScreen';
import { AppText } from '../../components/ui/AppText';
import { AppInput } from '../../components/ui/AppInput';
import { AppAvatar } from '../../components/ui/AppAvatar';
import { AppButton } from '../../components/ui/AppButton';
import { EmptyState } from '../../components/ui/EmptyState';
import { peopleApi, type PersonWithCategories } from '../../services/api/people';
import type { Pagination } from '../../services/api/categories';
import { useAppTheme } from '../../theme/ThemeProvider';
import { useGoBack } from '../../navigation/useGoBack';

const PAGE_SIZE = 30;

export function PeopleScreen() {
  const router = useRouter();
  const goBack = useGoBack('/(tabs)');
  const { colors } = useAppTheme();
  const [people, setPeople] = useState<PersonWithCategories[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const loadPeople = useCallback(async (
    page = 1,
    append = false,
    query = search,
    refresh = false,
  ) => {
    const currentRequest = ++requestId.current;
    if (append) setLoadingMore(true);
    else if (!refresh) setLoading(true);

    setError(null);
    try {
      const response = await peopleApi.getAll({
        page,
        limit: PAGE_SIZE,
        search: query.trim() || undefined,
      });
      if (currentRequest !== requestId.current) return;
      setPeople((current) => append ? [...current, ...response.data] : response.data);
      setPagination(response.pagination);
    } catch (err) {
      if (currentRequest !== requestId.current) return;
      setError(err instanceof Error ? err.message : 'We couldn’t load people. Please try again.');
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => void loadPeople(1, false, search), search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [loadPeople, search]);

  const refresh = () => {
    setRefreshing(true);
    void loadPeople(1, false, search, true);
  };

  const loadMore = () => {
    if (!pagination || pagination.page >= pagination.totalPages || loadingMore) return;
    void loadPeople(pagination.page + 1, true, search);
  };

  return (
    <AppScreen refreshing={refreshing} onRefresh={refresh}>
      <View style={styles.container}>
        <Pressable onPress={() => goBack()} style={styles.back}>
          <Ionicons name="arrow-back" size={19} color={colors.textSecondary} />
          <AppText variant="bodySmall" tone="secondary">Back</AppText>
        </Pressable>

        <View style={styles.heading}>
          <AppText variant="display">Discover People</AppText>
          <AppText variant="bodySmall" tone="secondary">
            Browse everyone currently included in Public Choice. Open a profile to learn more or vote in a category.
          </AppText>
        </View>

        <AppInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search people..."
          autoCapitalize="none"
          returnKeyType="search"
        />

        <View style={styles.resultsHeader}>
          <AppText variant="subheading">All People</AppText>
          <AppText variant="caption" tone="muted">{pagination?.total ?? people.length} people</AppText>
        </View>

        {loading && people.length === 0 ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : error && people.length === 0 ? (
          <EmptyState title="People didn’t load" description={error} actionLabel="Try again" onAction={() => void loadPeople()} />
        ) : people.length === 0 ? (
          <EmptyState
            title={search ? 'No matching people' : 'No people yet'}
            description={search ? 'Try another name.' : 'People will appear here when suggestions are published.'}
            actionLabel={search ? 'Clear search' : undefined}
            onAction={search ? () => setSearch('') : undefined}
          />
        ) : (
          <View style={styles.list}>
            {people.map((person) => (
              <Pressable
                key={person.id}
                onPress={() => router.push({ pathname: '/person/[slug]', params: { slug: person.slug, ...(person.categories[0]?.slug ? { categoryId: person.categories[0].slug } : {}) } })}
                style={[styles.personRow, { backgroundColor: colors.surfaceElevated }]}
              >
                <AppAvatar name={person.name} imageUrl={person.imageUrl} size={48} />
                <View style={styles.personInfo}>
                  <AppText variant="bodyMedium" numberOfLines={1}>{person.name}</AppText>
                  <AppText variant="caption" tone="muted" numberOfLines={2}>
                    {person.categories.map((category) => category.name).join(' · ') || 'No category listed'}
                  </AppText>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </Pressable>
            ))}
          </View>
        )}

        {error && people.length > 0 ? <AppText variant="caption" tone="secondary">Some results could not be loaded: {error}</AppText> : null}
        {pagination && pagination.page < pagination.totalPages ? (
          <AppButton title={loadingMore ? 'Loading...' : 'Load More People'} variant="secondary" fullWidth loading={loadingMore} disabled={loadingMore} onPress={loadMore} />
        ) : null}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 18, paddingBottom: 48 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', paddingVertical: 5 },
  heading: { gap: 6 },
  resultsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  list: { gap: 9 },
  personRow: { minHeight: 76, borderRadius: 19, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  personInfo: { flex: 1, minWidth: 0, gap: 4 },
  loader: { marginTop: 34 },
});
