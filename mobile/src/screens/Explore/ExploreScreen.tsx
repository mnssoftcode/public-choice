import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@react-native-vector-icons/ionicons';

import { AppScreen } from '../../components/ui/AppScreen';
import { AppText } from '../../components/ui/AppText';
import { AppCard } from '../../components/ui/AppCard';
import { AppChip } from '../../components/ui/AppChip';
import { AppBadge } from '../../components/ui/AppBadge';
import { AppButton } from '../../components/ui/AppButton';
import { AppInput } from '../../components/ui/AppInput';
import { EmptyState } from '../../components/ui/EmptyState';

import { useAppTheme } from '../../theme/ThemeProvider';
import { useGoBack } from '../../navigation/useGoBack';
import {
  categoriesApi,
  type Category,
  type Pagination,
} from '../../services/api/categories';

type Filter = 'all' | 'featured';
const PAGE_SIZE = 30;

export function ExploreScreen() {
  const router = useRouter();
  const goBack = useGoBack('/(tabs)');
  const { colors } = useAppTheme();

  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const loadCategories = useCallback(async (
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
      if (filter === 'featured' && !append) {
        const response = await categoriesApi.getFeatured(20);
        if (currentRequest !== requestId.current) return;

        const normalizedQuery = query.trim().toLowerCase();
        const matches = normalizedQuery
          ? response.data.filter((category) =>
              category.name.toLowerCase().includes(normalizedQuery) ||
              (category.description ?? '').toLowerCase().includes(normalizedQuery),
            )
          : response.data;

        setCategories(matches);
        setPagination({ page: 1, limit: 20, total: matches.length, totalPages: 1 });
      } else {
        const response = await categoriesApi.getAll({
          page,
          limit: PAGE_SIZE,
          search: query.trim() || undefined,
        });

        if (currentRequest !== requestId.current) return;

        setCategories((current) =>
          append ? [...current, ...response.data] : response.data,
        );
        setPagination(response.pagination);
      }
    } catch (err) {
      if (currentRequest !== requestId.current) return;
      setError(
        err instanceof Error
          ? err.message
          : 'We couldn’t load categories. Please try again.',
      );
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    }
  }, [filter, search]);

  useEffect(() => {
    const timer = setTimeout(
      () => void loadCategories(1, false, search),
      search ? 300 : 0,
    );

    return () => clearTimeout(timer);
  }, [loadCategories, search]);

  const filteredCategories = categories;

  const refreshCategories = () => {
    setRefreshing(true);
    void loadCategories(1, false, search, true);
  };

  const loadMore = () => {
    if (!pagination || pagination.page >= pagination.totalPages || loadingMore) return;
    void loadCategories(pagination.page + 1, true, search);
  };

  const openCategory = (slug: string) => {
    router.push({ pathname: '/category/[slug]', params: { slug } });
  };

  return (
    <AppScreen
      refreshing={refreshing}
      onRefresh={refreshCategories}
    >
      <View style={styles.container}>
        <Pressable onPress={() => goBack()} style={styles.back}>
          <Ionicons name="arrow-back" size={19} color={colors.textSecondary} />
          <AppText variant="bodySmall" tone="secondary">Back</AppText>
        </Pressable>

        <View style={styles.heading}>
          <AppText variant="display">Explore Categories</AppText>
          <AppText variant="bodySmall" tone="secondary">
            Find a category, discover its people, and explore community voting.
          </AppText>
        </View>

        <AppInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search categories..."
          autoCapitalize="none"
          returnKeyType="search"
        />

        <View style={styles.filters}>
          <AppChip
            label={`All categories (${pagination?.total ?? categories.length})`}
            selected={filter === 'all'}
            onPress={() => setFilter('all')}
          />
          <AppChip
            label="Featured"
            selected={filter === 'featured'}
            onPress={() => setFilter('featured')}
          />
        </View>

        {loading && categories.length === 0 ? (
          <View style={styles.statusContainer}>
            <ActivityIndicator size="large" color={colors.textPrimary} />
            <AppText variant="bodySmall" tone="muted">Loading categories...</AppText>
          </View>
        ) : error && categories.length === 0 ? (
          <EmptyState
            title="Categories didn’t load"
            description={error}
            actionLabel="Try again"
            onAction={() => void loadCategories()}
          />
        ) : filteredCategories.length > 0 ? (
          <View style={styles.grid}>
            {filteredCategories.map((category) => (
              <Pressable
                key={category.id}
                onPress={() => openCategory(category.slug)}
                style={styles.cardWidth}
              >
                <AppCard
                  variant="elevated"
                  padding={17}
                  style={styles.categoryCard}
                >
                  <View style={styles.cardTop}>
                    <View style={[styles.iconWrap, { backgroundColor: colors.surfaceMuted }]}>
                      <Ionicons name="grid-outline" size={20} color={colors.textPrimary} />
                    </View>
                    {category.isFeatured ? <AppBadge label="FEATURED" /> : null}
                  </View>

                  <View style={styles.cardBody}>
                    <AppText variant="subheading" numberOfLines={2}>
                      {category.name}
                    </AppText>
                    <AppText
                      variant="bodySmall"
                      tone="secondary"
                      numberOfLines={2}
                    >
                      {category.description || 'Explore people and community rankings in this category.'}
                    </AppText>
                  </View>

                  <View style={styles.cardFooter}>
                    <AppText variant="caption" tone="muted">Explore category</AppText>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  </View>
                </AppCard>
              </Pressable>
            ))}
          </View>
        ) : (
          <EmptyState
            title={search ? 'No matching categories' : filter === 'featured' ? 'No featured categories' : 'No categories yet'}
            description={search ? 'Try a different search term.' : filter === 'featured' && pagination && pagination.page < pagination.totalPages ? 'Load more categories to check the remaining results.' : 'Categories will appear here when they are available in Public Choice.'}
            actionLabel={search ? 'Clear search' : filter === 'featured' ? 'Show all categories' : undefined}
            onAction={search ? () => setSearch('') : filter === 'featured' ? () => setFilter('all') : undefined}
          />
        )}

        {error && categories.length > 0 ? (
          <AppText variant="caption" tone="secondary">Some categories could not be loaded: {error}</AppText>
        ) : null}

        {pagination && pagination.page < pagination.totalPages ? (
          <AppButton
            title={loadingMore ? 'Loading...' : 'Load More Categories'}
            variant="secondary"
            fullWidth
            loading={loadingMore}
            disabled={loadingMore}
            onPress={loadMore}
          />
        ) : null}

        <Pressable
          onPress={() => router.push('/(tabs)/propose')}
          style={[styles.proposalCallout, { backgroundColor: colors.surfaceMuted }]}
        >
          <AppText variant="subheading">Can’t find a category?</AppText>
          <AppText variant="bodySmall" tone="secondary">
            Suggest a new category and invite the community to support it. Category suggestions need 500 supports to be published.
          </AppText>
          <View style={styles.proposalAction}>
            <AppText variant="bodyMedium">+ Suggest a Category →</AppText>
          </View>
        </Pressable>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 19, paddingBottom: 80 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', paddingVertical: 5 },
  heading: { gap: 6 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 11 },
  cardWidth: { width: '48.5%' },
  categoryCard: { minHeight: 190, borderRadius: 23, justifyContent: 'space-between', gap: 14 },
  cardTop: { minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  iconWrap: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  cardBody: { gap: 7 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 5 },
  statusContainer: { minHeight: 180, alignItems: 'center', justifyContent: 'center', gap: 12 },
  proposalCallout: { padding: 19, borderRadius: 25, gap: 9 },
  proposalAction: { marginTop: 4 },
});
