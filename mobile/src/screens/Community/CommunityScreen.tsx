import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { AppScreen } from "../../components/ui/AppScreen";
import { AppText } from "../../components/ui/AppText";
import { AppButton } from "../../components/ui/AppButton";
import { AppCard } from "../../components/ui/AppCard";
import { AppBadge } from "../../components/ui/AppBadge";
import { AppInput } from "../../components/ui/AppInput";
import { AppProgressBar } from "../../components/ui/AppProgressBar";
import { AppAvatar } from "../../components/ui/AppAvatar";
import { EmptyState } from "../../components/ui/EmptyState";

import { categoriesApi, type Category } from "../../services/api/categories";
import {
  proposalsApi,
  type Proposal,
  type ProposalType,
} from "../../services/api/proposals";
import { authService } from "../../services/auth/authService";

import { useAppTheme } from "../../theme/ThemeProvider";

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function CommunityScreen() {
  const { colors } = useAppTheme();

  const [activeType, setActiveType] = useState<ProposalType>("PERSON");
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categoryError, setCategoryError] = useState<string | null>(null);

  const [modalVisible, setModalVisible] = useState(false);
  const [newType, setNewType] = useState<ProposalType>("PERSON");
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // Refs block a second tap before React re-renders the disabled button.
  const submitInFlight = useRef(false);
  const supportInFlight = useRef(false);
  const [supportingId, setSupportingId] = useState<string | null>(null);

  const filteredProposals = useMemo(
    () => proposals.filter((item) => item.type === activeType),
    [proposals, activeType],
  );

  const loadData = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    }

    setError(null);

    try {
      const token = await authService.getAccessToken();

      if (!token) {
        throw new Error("Your anonymous session is unavailable.");
      }

      const response = await proposalsApi.getAll(token, {
        page: 1,
        limit: 50,
      });

      setProposals(response.data);
      console.log(
        "[COMMUNITY PROPOSAL IMAGES]",
        response.data
          .filter((proposal) => proposal.type === "PERSON")
          .map((proposal) => ({
            title: proposal.title,
            imageUrl: proposal.imageUrl,
            enrichmentStatus: proposal.enrichmentStatus,
          })),
      );

      try {
        const categoryResponse = await categoriesApi.getAll({
          page: 1,
          limit: 50,
        });

        setCategories(categoryResponse.data);
        setCategoryError(null);
      } catch (categoryLoadError) {
        setCategoryError(
          getErrorMessage(categoryLoadError, "Unable to load categories."),
        );
      }
    } catch (loadError) {
      setError(
        getErrorMessage(loadError, "Unable to load community proposals."),
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadData]);

  const refreshData = () => {
    setRefreshing(true);
    void loadData(false);
  };

  const openProposalForm = () => {
    setNewType(activeType);
    setNewTitle("");
    setNewDescription("");
    setSelectedCategoryId("");
    setModalVisible(true);
  };

  const submitProposal = async () => {
    if (submitInFlight.current) return;

    const title = newTitle.trim();
    const description = newDescription.trim();

    if (title.length < 2) {
      Alert.alert("Name required", "Enter a title with at least 2 characters.");
      return;
    }

    if (newType === "PERSON" && !selectedCategoryId) {
      Alert.alert(
        "Category required",
        "Select the ranking category for this person.",
      );
      return;
    }

    submitInFlight.current = true;
    setSubmitting(true);

    try {
      const token = await authService.getAccessToken();

      if (!token) {
        throw new Error("Your anonymous session is unavailable.");
      }

      const createdProposal = await proposalsApi.create(token, {
        type: newType,
        title,
        ...(description ? { description } : {}),
        ...(newType === "PERSON"
          ? { targetCategoryId: selectedCategoryId }
          : {}),
      });

      setProposals((current) => [
        createdProposal,
        ...current.filter((item) => item.id !== createdProposal.id),
      ]);

      setActiveType(newType);
      setModalVisible(false);
      setNewTitle("");
      setNewDescription("");
      setSelectedCategoryId("");

      Alert.alert(
        "Proposal submitted",
        "Your proposal has been created successfully. Your first support has been recorded automatically.",
      );
    } catch (submitError) {
      Alert.alert(
        "Unable to submit proposal",
        getErrorMessage(submitError, "Something went wrong. Please try again."),
      );
    } finally {
      submitInFlight.current = false;
      setSubmitting(false);
    }
  };

  const supportProposal = async (proposalId: string) => {
    if (supportInFlight.current) return;

    supportInFlight.current = true;
    setSupportingId(proposalId);

    try {
      const token = await authService.getAccessToken();

      if (!token) {
        throw new Error("Your anonymous session is unavailable.");
      }

      const response = await proposalsApi.support(token, proposalId);

      setProposals((current) =>
        current.map((proposal) =>
          proposal.id === proposalId ? response.proposal : proposal,
        ),
      );

      if (response.published) {
        Alert.alert(
          "Automatically published",
          "The proposal reached its community support threshold and has been published.",
        );
      } else {
        Alert.alert(
          "Support recorded",
          "Your support has been successfully recorded.",
        );
      }
    } catch (supportError) {
      Alert.alert(
        "Unable to support proposal",
        getErrorMessage(
          supportError,
          "Something went wrong. Please try again.",
        ),
      );
    } finally {
      supportInFlight.current = false;
      setSupportingId(null);
    }
  };

  return (
    <>
      <AppScreen refreshing={refreshing} onRefresh={refreshData}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View style={styles.heading}>
              <AppText variant="mono" tone="muted">
                Community
              </AppText>
              <AppText variant="display">Proposals</AppText>
            </View>

            <AppButton
              title="+ Propose"
              onPress={openProposalForm}
              size="medium"
            />
          </View>

          <View style={styles.previewRow}>
            <AppBadge label="LIVE DATA" />
            <AppText variant="caption" tone="muted">
              Community proposals · synced
            </AppText>
          </View>

          <View
            style={[styles.segment, { backgroundColor: colors.surfaceMuted }]}
          >
            <Pressable
              onPress={() => setActiveType("PERSON")}
              style={[
                styles.segmentItem,
                activeType === "PERSON" && {
                  backgroundColor: colors.primary,
                },
              ]}
            >
              <AppText
                variant="bodyMedium"
                style={{
                  color:
                    activeType === "PERSON"
                      ? colors.onPrimary
                      : colors.textSecondary,
                }}
              >
                People (100 Goal)
              </AppText>
            </Pressable>

            <Pressable
              onPress={() => setActiveType("CATEGORY")}
              style={[
                styles.segmentItem,
                activeType === "CATEGORY" && {
                  backgroundColor: colors.primary,
                },
              ]}
            >
              <AppText
                variant="bodyMedium"
                style={{
                  color:
                    activeType === "CATEGORY"
                      ? colors.onPrimary
                      : colors.textSecondary,
                }}
              >
                Categories (500)
              </AppText>
            </Pressable>
          </View>

          <View
            style={[styles.callout, { backgroundColor: colors.surfaceMuted }]}
          >
            <AppText variant="bodySmall" tone="secondary">
              <AppText variant="bodyMedium">
                Proposal Support ≠ Ranking Vote.
              </AppText>{" "}
              Supporting qualifies a proposal for automatic publication.
            </AppText>
          </View>

          <View style={styles.proposalList}>
            {loading ? (
              <View style={styles.stateContainer}>
                <ActivityIndicator color={colors.primary} size="large" />
                <AppText variant="bodySmall" tone="secondary">
                  Loading community proposals...
                </AppText>
              </View>
            ) : error && proposals.length === 0 ? (
              <EmptyState
                title="Unable to load proposals"
                description={error}
                actionLabel="Try Again"
                onAction={() => void loadData()}
              />
            ) : filteredProposals.length > 0 ? (
              filteredProposals.map((proposal) => {
                const percentage = Math.min(
                  100,
                  (proposal.supportCount / proposal.threshold) * 100,
                );

                const published = proposal.status === "PUBLISHED";
                const isSupporting = supportingId === proposal.id;

                const subtitle =
                  proposal.type === "PERSON"
                    ? proposal.targetCategory?.name
                      ? `PERSON · ${proposal.targetCategory.name.toUpperCase()}`
                      : "PERSON PROPOSAL"
                    : "NEW RANKING CATEGORY";

                return (
                  <AppCard
                    key={proposal.id}
                    variant="elevated"
                    padding={19}
                    style={styles.proposalCard}
                  >
                    <View style={styles.proposalHeader}>
                      {proposal.type === "PERSON" ? (
                        <AppAvatar
                          name={proposal.title}
                          imageUrl={proposal.imageUrl}
                          size={48}
                        />
                      ) : null}
                      <View style={styles.proposalHeading}>
                        <AppText variant="mono" tone="muted">
                          {subtitle}
                        </AppText>

                        <AppText variant="title">{proposal.title}</AppText>
                      </View>

                      {published ? (
                        <AppBadge label="Added to Public Choice" />
                      ) : (
                        <View
                          style={[
                            styles.percentagePill,
                            { backgroundColor: colors.surfaceMuted },
                          ]}
                        >
                          <AppText variant="monoMedium">
                            {Math.round(percentage)}%
                          </AppText>
                        </View>
                      )}
                    </View>

                    <AppText variant="bodySmall" tone="secondary">
                      {proposal.enrichmentBio ||
                        proposal.description ||
                        "Submitted by a community member."}
                    </AppText>

                    <View style={styles.supportMeta}>
                      <AppText variant="mono" tone="muted">
                        COMMUNITY SUPPORT
                      </AppText>

                      <AppText variant="monoMedium">
                        {proposal.supportCount} / {proposal.threshold}
                      </AppText>
                    </View>

                    <AppProgressBar progress={percentage} height={8} />

                    <AppButton
                      title={
                        isSupporting
                          ? "Recording Support..."
                          : published
                            ? "Automatically Published"
                            : proposal.supportedByUser
                              ? "Supported by Your Anon ID ✓"
                              : "+ Support this Suggestion"
                      }
                      variant={
                        proposal.supportedByUser || published
                          ? "secondary"
                          : "primary"
                      }
                      fullWidth
                      disabled={
                        isSupporting ||
                        proposal.supportedByUser ||
                        proposal.status !== "OPEN"
                      }
                      onPress={() => void supportProposal(proposal.id)}
                    />
                  </AppCard>
                );
              })
            ) : (
              <EmptyState
                title="No proposals yet"
                description="Be the first to submit a proposal in this section."
                actionLabel="Create Proposal"
                onAction={openProposalForm}
              />
            )}
          </View>
        </View>
      </AppScreen>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              if (!submitting) setModalVisible(false);
            }}
          />

          <ScrollView
            style={[styles.modalSheet, { backgroundColor: colors.background }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.modalSheetContent}
          >
            <View style={styles.modalHeader}>
              <AppText variant="mono" tone="muted">
                Community Governance
              </AppText>

              <Pressable
                disabled={submitting}
                onPress={() => setModalVisible(false)}
                style={[
                  styles.closeButton,
                  { backgroundColor: colors.surfaceMuted },
                ]}
              >
                <AppText variant="heading">×</AppText>
              </Pressable>
            </View>

            <AppText variant="title">Submit Proposal</AppText>

            <AppText variant="bodySmall" tone="secondary">
              Reaching the required community support threshold qualifies a
              proposal for automatic publication.
            </AppText>

            <AppText variant="bodyMedium">Proposal Type</AppText>

            <View
              style={[styles.segment, { backgroundColor: colors.surfaceMuted }]}
            >
              <Pressable
                disabled={submitting}
                onPress={() => setNewType("PERSON")}
                style={[
                  styles.segmentItem,
                  newType === "PERSON" && {
                    backgroundColor: colors.primary,
                  },
                ]}
              >
                <AppText
                  variant="bodySmall"
                  style={{
                    color:
                      newType === "PERSON"
                        ? colors.onPrimary
                        : colors.textSecondary,
                  }}
                >
                  Person · 100
                </AppText>
              </Pressable>

              <Pressable
                disabled={submitting}
                onPress={() => {
                  setNewType("CATEGORY");
                  setSelectedCategoryId("");
                }}
                style={[
                  styles.segmentItem,
                  newType === "CATEGORY" && {
                    backgroundColor: colors.primary,
                  },
                ]}
              >
                <AppText
                  variant="bodySmall"
                  style={{
                    color:
                      newType === "CATEGORY"
                        ? colors.onPrimary
                        : colors.textSecondary,
                  }}
                >
                  Category · 500
                </AppText>
              </Pressable>
            </View>

            {newType === "PERSON" ? (
              <View style={styles.categorySelector}>
                <AppText variant="bodyMedium">Which category should this person appear in?</AppText>

                {categoryError ? (
                  <AppText variant="caption" tone="muted">
                    {categoryError}
                  </AppText>
                ) : categories.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.categoryOptions}
                  >
                    {categories.map((category) => {
                      const selected = selectedCategoryId === category.id;

                      return (
                        <Pressable
                          key={category.id}
                          disabled={submitting}
                          onPress={() => setSelectedCategoryId(category.id)}
                          style={[
                            styles.categoryOption,
                            {
                              backgroundColor: selected
                                ? colors.primary
                                : colors.surfaceMuted,
                            },
                          ]}
                        >
                          <AppText
                            variant="bodySmall"
                            style={{
                              color: selected
                                ? colors.onPrimary
                                : colors.textSecondary,
                            }}
                          >
                            {category.name}
                          </AppText>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                ) : (
                  <AppText variant="bodySmall" tone="secondary">
                    No categories are available. Refresh the screen and try
                    again.
                  </AppText>
                )}
              </View>
            ) : null}

            <AppInput
              label="Person's Name / Category Name"
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder={
                newType === "PERSON"
                  ? "e.g. Cillian Murphy"
                  : "e.g. Chess Grandmasters"
              }
              autoCapitalize="words"
              editable={!submitting}
            />

            <AppInput
              label="Short Context / Description (optional)"
              value={newDescription}
              onChangeText={setNewDescription}
              placeholder="Share a little about their contribution or why they fit this category."
              multiline
              numberOfLines={3}
              editable={!submitting}
            />

            <AppButton
              title={submitting ? "Submitting..." : "Submit Suggestion"}
              fullWidth
              size="large"
              disabled={submitting}
              onPress={() => void submitProposal()}
            />

            <AppText variant="caption" tone="muted" style={styles.modalNote}>
              Your first community support is added automatically.
            </AppText>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 19,
    paddingBottom: 80,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  heading: {
    flex: 1,
    gap: 5,
  },
  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  segment: {
    borderRadius: 999,
    padding: 5,
    flexDirection: "row",
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    minHeight: 46,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 7,
  },
  callout: {
    padding: 16,
    borderRadius: 23,
  },
  proposalList: {
    gap: 13,
  },
  proposalCard: {
    borderRadius: 28,
    gap: 15,
  },
  proposalHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  proposalHeading: {
    flex: 1,
    gap: 6,
  },
  percentagePill: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  supportMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  stateContainer: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 30,
  },
  categorySelector: {
    gap: 10,
  },
  categoryOptions: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 3,
  },
  categoryOption: {
    borderRadius: 999,
    paddingHorizontal: 15,
    paddingVertical: 11,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalSheet: {
    maxHeight: "90%",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    overflow: "hidden",
  },
  modalSheetContent: {
    padding: 23,
    paddingBottom: 34,
    gap: 14,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  modalNote: {
    textAlign: "center",
  },
});
