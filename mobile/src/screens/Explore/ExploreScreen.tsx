import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@react-native-vector-icons/ionicons";

import { AppScreen } from "../../components/ui/AppScreen";
import { AppText } from "../../components/ui/AppText";
import { AppCard } from "../../components/ui/AppCard";
import { AppChip } from "../../components/ui/AppChip";
import { AppBadge } from "../../components/ui/AppBadge";
import { EmptyState } from "../../components/ui/EmptyState";

import { useAppTheme } from "../../theme/ThemeProvider";
import { categoriesApi, type Category } from "../../services/api/categories";

type Filter = "all" | "featured";

export function ExploreScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();

  const [filter, setFilter] = useState<Filter>("all");
  const [categories, setCategories] = useState<Category[]>([]);
  const [totalCategories, setTotalCategories] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    try {
      const response = await categoriesApi.getAll({
        page: 1,
        limit: 50,
      });

      setError(null);
      setCategories(response.data);
      setTotalCategories(response.pagination.total);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load categories. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshCategories = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadCategories();
    } finally {
      setRefreshing(false);
    }
  }, [loadCategories]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadCategories();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadCategories]);

  const featuredCount = useMemo(
    () => categories.filter((category) => category.isFeatured).length,
    [categories],
  );

  const filteredCategories = useMemo(
    () =>
      filter === "all"
        ? categories
        : categories.filter((category) => category.isFeatured),
    [categories, filter],
  );

  const openCategory = (slug: string) => {
    router.push({ pathname: "/category/[slug]", params: { slug } });
  };

  return (
    <AppScreen
      refreshing={refreshing}
      onRefresh={() => void refreshCategories()}
    >
      <View style={styles.container}>
        <View style={styles.heading}>
          <AppText variant="mono" tone="muted">
            PUBLIC CHOICE DIRECTORY
          </AppText>
          <AppText variant="display">Explore Boards</AppText>
        </View>

        <Pressable
          onPress={() => router.push("/(tabs)/search")}
          style={[
            styles.searchPill,
            { backgroundColor: colors.surfaceElevated },
          ]}
        >
          <Ionicons name="search-outline" size={19} color={colors.textMuted} />
          <AppText variant="body" tone="muted">
            Search categories or personalities...
          </AppText>
        </Pressable>

        <View style={styles.filters}>
          <AppChip
            label={`All Boards (${totalCategories})`}
            selected={filter === "all"}
            onPress={() => setFilter("all")}
          />
          <AppChip
            label={`Featured (${featuredCount})`}
            selected={filter === "featured"}
            onPress={() => setFilter("featured")}
          />
        </View>

        {loading ? (
          <View style={styles.statusContainer}>
            <ActivityIndicator size="large" color={colors.textPrimary} />
            <AppText variant="bodySmall" tone="muted">
              Loading categories...
            </AppText>
          </View>
        ) : error ? (
          <View
            style={[
              styles.errorContainer,
              { backgroundColor: colors.surfaceMuted },
            ]}
          >
            <Ionicons
              name="cloud-offline-outline"
              size={28}
              color={colors.textMuted}
            />
            <AppText variant="subheading">
              Couldn&apos;t load categories
            </AppText>
            <AppText variant="bodySmall" tone="secondary">
              {error}
            </AppText>
            <Pressable
              onPress={() => {
                setLoading(true);
                setError(null);
                void loadCategories();
              }}
            >
              <AppText variant="bodyMedium">Try again →</AppText>
            </Pressable>
          </View>
        ) : filteredCategories.length > 0 ? (
          <View style={styles.grid}>
            {filteredCategories.map((category, index) => {
              const featured = index === 0;

              return (
                <Pressable
                  key={category.id}
                  onPress={() => openCategory(category.slug)}
                  style={featured ? styles.featuredWidth : styles.halfWidth}
                >
                  <AppCard
                    variant="elevated"
                    padding={featured ? 20 : 16}
                    style={[
                      styles.categoryCard,
                      featured ? styles.featuredCard : styles.standardCard,
                    ]}
                  >
                    <View style={styles.cardTop}>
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

                    <View style={styles.cardBody}>
                      <AppText
                        variant={featured ? "title" : "heading"}
                        numberOfLines={2}
                      >
                        {category.name}
                      </AppText>

                      {featured ? (
                        <AppText
                          variant="bodySmall"
                          tone="secondary"
                          style={styles.featuredDescription}
                        >
                          {category.description ||
                            "Explore people and rankings in this category."}
                        </AppText>
                      ) : null}
                    </View>

                    <View style={styles.cardFooter}>
                      <AppText variant="mono" tone="muted">
                        {category.isFeatured ? "FEATURED" : "PUBLIC BOARD"}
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
          <EmptyState
            title={
              filter === "featured"
                ? "No featured boards"
                : "No categories available"
            }
            description={
              filter === "featured"
                ? "Featured ranking boards will appear here."
                : "There are no active ranking categories yet."
            }
          />
        )}

        <Pressable
          onPress={() => router.push("/(tabs)/propose")}
          style={[
            styles.proposalCallout,
            { backgroundColor: colors.surfaceMuted },
          ]}
        >
          <AppText variant="subheading">Missing a category?</AppText>
          <AppText variant="bodySmall" tone="secondary">
            Propose a new ranking board. 500 community supports are required for
            category publication.
          </AppText>
          <View style={styles.proposalAction}>
            <AppText variant="bodyMedium">+ Propose New Category →</AppText>
          </View>
        </Pressable>

        <AppText variant="caption" tone="muted" style={styles.previewNote}>
          Live category directory
        </AppText>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 19,
    paddingBottom: 80,
  },
  heading: {
    gap: 5,
  },
  searchPill: {
    minHeight: 54,
    borderRadius: 999,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  filters: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 11,
  },
  featuredWidth: {
    width: "100%",
  },
  halfWidth: {
    width: "48.5%",
  },
  categoryCard: {
    borderRadius: 28,
    justifyContent: "space-between",
    gap: 17,
  },
  featuredCard: {
    minHeight: 220,
  },
  standardCard: {
    minHeight: 154,
  },
  cardTop: {
    minHeight: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  cardBody: {
    gap: 8,
  },
  featuredDescription: {
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 5,
  },
  statusContainer: {
    minHeight: 180,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  errorContainer: {
    padding: 22,
    borderRadius: 24,
    alignItems: "center",
    gap: 12,
  },
  proposalCallout: {
    padding: 19,
    borderRadius: 28,
    gap: 9,
  },
  proposalAction: {
    marginTop: 4,
  },
  previewNote: {
    textAlign: "center",
  },
});
