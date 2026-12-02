import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@react-native-vector-icons/ionicons';

import { AppScreen } from '../../components/ui/AppScreen';
import { AppText } from '../../components/ui/AppText';
import { AppInput } from '../../components/ui/AppInput';
import { AppCard } from '../../components/ui/AppCard';
import { AppAvatar } from '../../components/ui/AppAvatar';
import { AppBadge } from '../../components/ui/AppBadge';
import { EmptyState } from '../../components/ui/EmptyState';

import { useAppTheme } from '../../theme/ThemeProvider';
import { categoriesApi, type Category } from '../../services/api/categories';
import {
  peopleApi,
  type PersonWithCategories,
} from '../../services/api/people';

export function SearchScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();

  const [query, setQuery] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [people, setPeople] = useState<PersonWithCategories[]>([]);
  const [categoryTotal, setCategoryTotal] = useState(0);
  const [peopleTotal, setPeopleTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const normalizedQuery = query.trim();
  const refreshRequested = useRef(false);

  const refreshSearch = useCallback(() => {
    refreshRequested.current = true;
    setRefreshing(true);
    setRetryKey((value) => value + 1);
  }, []);

  useEffect(() => {
    let isActive = true;
    const isRefresh = refreshRequested.current;

    const timeout = setTimeout(async () => {
      try {
        if (!isRefresh) setLoading(true);
        setError(null);

        const [categoryResponse, peopleResponse] = await Promise.all([
          categoriesApi.getAll({
            search: normalizedQuery || undefined,
            page: 1,
            limit: 50,
          }),
          peopleApi.getGlobalLeaderboard({
            search: normalizedQuery || undefined,
            page: 1,
            limit: 30,
          }),
        ]);

        if (!isActive) return;

        setCategories(categoryResponse.data);
        setPeople(peopleResponse.data);
        setCategoryTotal(categoryResponse.pagination.total);
        setPeopleTotal(peopleResponse.pagination.total);
      } catch (err) {
        if (!isActive) return;

        setError(
          err instanceof Error
            ? err.message
            : 'Unable to search. Please try again.',
        );
      } finally {
        if (isActive) {
          setLoading(false);

          if (isRefresh) {
            refreshRequested.current = false;
            setRefreshing(false);
          }
        }
      }
    }, 300);

    return () => {
      isActive = false;
      clearTimeout(timeout);
    };
  }, [normalizedQuery, retryKey]);

  const openCategory = (slug: string) => {
    router.push({
      pathname: '/category/[slug]',
      params: { slug },
    });
  };

  const openPerson = (person: PersonWithCategories) => {
    const categorySlug = person.categories[0]?.slug;

    router.push({
      pathname: '/person/[slug]',
      params: {
        slug: person.slug,
        ...(categorySlug ? { categoryId: categorySlug } : {}),
      },
    });
  };

  return (
    <AppScreen
      refreshing={refreshing}
      onRefresh={refreshSearch}
    >
      <View style={styles.container}>
        {/* Heading */}
        <View style={styles.heading}>
          <AppText variant="mono" tone="muted">
            PUBLIC CHOICE DISCOVERY
          </AppText>
          <AppText variant="display">Global Search</AppText>
        </View>

        {/* Search pill */}
        <View
          style={[
            styles.searchContainer,
            { backgroundColor: colors.surfaceElevated },
          ]}
        >
          <Ionicons
            name="search-outline"
            size={20}
            color={colors.textMuted}
          />

          <AppInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search Arijit, Messi, Singers..."
            autoCapitalize="none"
            returnKeyType="search"
            containerStyle={styles.searchInput}
            style={styles.searchInputStyle}
          />

          {query.length > 0 ? (
            <Pressable
              onPress={() => setQuery('')}
              accessibilityLabel="Clear search"
            >
              <Ionicons
                name="close-circle"
                size={20}
                color={colors.textMuted}
              />
            </Pressable>
          ) : null}
        </View>

        {error ? (
          <View
            style={[
              styles.errorContainer,
              { backgroundColor: colors.surfaceMuted },
            ]}
          >
            <Ionicons
              name="cloud-offline-outline"
              size={25}
              color={colors.textMuted}
            />
            <AppText variant="subheading">Search unavailable</AppText>
            <AppText variant="bodySmall" tone="secondary">
              {error}
            </AppText>
            <Pressable onPress={() => setRetryKey((value) => value + 1)}>
              <AppText variant="bodyMedium">Try again →</AppText>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Categories */}
            <View style={styles.section}>
              <View style={styles.sectionHeading}>
                <AppText variant="bodyMedium" tone="secondary">
                  CATEGORIES ({categoryTotal})
                </AppText>
                <AppBadge label="BOARDS" />
              </View>

              {loading ? (
                <ActivityIndicator
                  size="small"
                  color={colors.textPrimary}
                  style={styles.inlineLoader}
                />
              ) : categories.length > 0 ? (
                <View style={styles.categoryGrid}>
                  {categories.map((category, index) => {
                    const featured = index === 0;

                    return (
                      <Pressable
                        key={category.id}
                        onPress={() => openCategory(category.slug)}
                        style={
                          featured
                            ? styles.featuredCategoryWidth
                            : styles.standardCategoryWidth
                        }
                      >
                        <AppCard
                          variant="elevated"
                          padding={featured ? 20 : 16}
                          style={[
                            styles.categoryCard,
                            featured
                              ? styles.featuredCategoryCard
                              : styles.standardCategoryCard,
                          ]}
                        >
                          <View style={styles.categoryCardTop}>
                            {category.isFeatured ? (
                              <AppBadge label="FEATURED" />
                            ) : (
                              <AppText variant="mono" tone="muted">
                                RANKING BOARD
                              </AppText>
                            )}

                            <Ionicons
                              name="arrow-up-outline"
                              size={17}
                              color={colors.textMuted}
                            />
                          </View>

                          <View style={styles.categoryCardBody}>
                            <AppText
                              variant={featured ? 'title' : 'heading'}
                              numberOfLines={2}
                            >
                              {category.name}
                            </AppText>

                            {featured && category.description ? (
                              <AppText variant="bodySmall" tone="secondary">
                                {category.description}
                              </AppText>
                            ) : null}
                          </View>

                          <View style={styles.categoryCardFooter}>
                            <AppText variant="mono" tone="muted">
                              {category.isFeatured
                                ? 'FEATURED'
                                : 'PUBLIC BOARD'}
                            </AppText>

                            <AppText variant="mono" tone="muted">
                              Open →
                            </AppText>
                          </View>
                        </AppCard>
                      </Pressable>
                    );
                  })}
                </View>
              ) : (
                <AppText variant="bodySmall" tone="muted">
                  No matching categories.
                </AppText>
              )}
            </View>

            {/* Personalities */}
            <View style={styles.section}>
              <View style={styles.sectionHeading}>
                <AppText variant="bodyMedium" tone="secondary">
                  PERSONALITIES ({peopleTotal})
                </AppText>
                <AppText variant="mono" tone="muted">
                  {normalizedQuery ? 'MATCHES' : 'GLOBAL RANKINGS'}
                </AppText>
              </View>

              {loading ? (
                <ActivityIndicator
                  size="small"
                  color={colors.textPrimary}
                  style={styles.inlineLoader}
                />
              ) : people.length > 0 ? (
                <View style={styles.peopleList}>
                  {people.map((person) => (
                    <Pressable
                      key={person.id}
                      onPress={() => openPerson(person)}
                    >
                      <AppCard
                        variant="elevated"
                        padding={14}
                        style={styles.personCard}
                      >
                        <View style={styles.personInfo}>
                          <AppAvatar name={person.name} imageUrl={person.imageUrl} size={47} />

                          <View style={styles.personDetails}>
                            <AppText variant="bodyMedium" numberOfLines={1}>
                              {person.name}
                            </AppText>

                            <AppText
                              variant="bodySmall"
                              tone="muted"
                              numberOfLines={1}
                            >
                              {person.categories
                                .map((category) => category.name)
                                .join(' • ')}
                            </AppText>
                          </View>
                        </View>

                        <AppText variant="mono" tone="secondary">
                          {(person.voteCount ?? 0).toLocaleString()}
                        </AppText>
                      </AppCard>
                    </Pressable>
                  ))}
                </View>
              ) : (
                <EmptyState
                  title="No matching personality found"
                  description="You can suggest this person for community support."
                  actionLabel="Suggest a Person"
                  onAction={() => router.push('/(tabs)/propose')}
                />
              )}
            </View>
          </>
        )}

        <AppText variant="caption" tone="muted" style={styles.previewNote}>
          Live global directory · Results from Public Choice
        </AppText>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 22,
    paddingBottom: 80,
  },
  heading: {
    gap: 5,
  },
  searchContainer: {
    minHeight: 56,
    borderRadius: 999,
    paddingHorizontal: 17,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInput: {
    flex: 1,
  },
  searchInputStyle: {
    minHeight: 52,
    paddingHorizontal: 0,
    backgroundColor: 'transparent',
  },
  section: {
    gap: 13,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 11,
  },
  featuredCategoryWidth: {
    width: '100%',
  },
  standardCategoryWidth: {
    width: '48.5%',
  },
  categoryCard: {
    borderRadius: 28,
    justifyContent: 'space-between',
    gap: 17,
  },
  featuredCategoryCard: {
    minHeight: 190,
  },
  standardCategoryCard: {
    minHeight: 155,
  },
  categoryCardTop: {
    minHeight: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  categoryCardBody: {
    gap: 8,
  },
  categoryCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 5,
  },
  peopleList: {
    gap: 10,
  },
  personCard: {
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  personInfo: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  personDetails: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  inlineLoader: {
    paddingVertical: 18,
  },
  errorContainer: {
    padding: 20,
    borderRadius: 24,
    alignItems: 'center',
    gap: 12,
  },
  previewNote: {
    textAlign: 'center',
  },
});
