import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  View,
  StyleSheet,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppScreen } from '../../components/ui/AppScreen';
import { AppText } from '../../components/ui/AppText';
import { AppCard } from '../../components/ui/AppCard';
import { AppButton } from '../../components/ui/AppButton';
import { AppBadge } from '../../components/ui/AppBadge';
import { AppProgressBar } from '../../components/ui/AppProgressBar';
import { EmptyState } from '../../components/ui/EmptyState';

import { useAppTheme } from '../../theme/ThemeProvider';
import { useGoBack } from '../../navigation/useGoBack';

import {
  categoriesApi,
  type Category,
} from '../../services/api/categories';

import {
  peopleApi,
  type PersonProfile,
} from '../../services/api/people';

import {
  votesApi,
  type MyVote,
  type VoteHistoryItem,
} from '../../services/api/votes';

import { authService } from '../../services/auth/authService';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function getRemainingDays(vote: MyVote): number {
  const remaining =
    new Date(vote.nextChangeAllowedAt).getTime() - Date.now();

  return Math.max(0, Math.ceil(remaining / (24 * 60 * 60 * 1000)));
}

function formatRemainingTime(nextChangeAllowedAt: string): string {
  const remainingMs = Date.parse(nextChangeAllowedAt) - Date.now();

  if (!Number.isFinite(remainingMs) || remainingMs <= 0) {
    return "Available soon";
  }

  const totalMinutes = Math.ceil(remainingMs / 60_000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  const parts: string[] = [];

  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);

  return parts.join(" ") + " remaining";
}

function getLockProgress(vote: MyVote): number {
  const elapsed = Date.now() - new Date(vote.lastChangedAt).getTime();

  return Math.max(
    0,
    Math.min(100, (elapsed / SEVEN_DAYS_MS) * 100),
  );
}

export function VotingScreen() {
  const router = useRouter();
  const goBack = useGoBack('/(tabs)');

  const { categoryId, pendingVotePersonSlug } =
    useLocalSearchParams<{
      categoryId: string;
      pendingVotePersonSlug: string;
    }>();

  const { colors } = useAppTheme();

  const [category, setCategory] = useState<Category | null>(null);
  const [candidate, setCandidate] = useState<PersonProfile | null>(null);
  const [existingVote, setExistingVote] = useState<MyVote | null>(null);
  const [history, setHistory] = useState<VoteHistoryItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  // Blocks a second tap before React re-renders the disabled button.
  const voteInFlight = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadBallot = useCallback(async () => {
    try {
      if (!categoryId || !pendingVotePersonSlug) {
        await Promise.resolve();
        throw new Error('Category or selected personality is missing.');
      }

      const [categoryResponse, personResponse, token] =
        await Promise.all([
          categoriesApi.getBySlug(categoryId),
          peopleApi.getBySlug(pendingVotePersonSlug),
          authService.getAccessToken(),
        ]);

      if (!token) {
        throw new Error('Your anonymous session is unavailable.');
      }

      const votesResponse = await votesApi.getMyVotes(token);

      const activeVote =
        votesResponse.data.find(
          (vote) => vote.category.id === categoryResponse.data.id,
        ) ?? null;

      setError(null);
      setActionError(null);
      setSuccessMessage(null);
      setCategory(categoryResponse.data);
      setCandidate(personResponse.data);
      setExistingVote(activeVote);

      try {
        const historyResponse = await votesApi.getHistory(token, 1, 5);
        setHistory(historyResponse.data);
      } catch {
        // The ballot remains usable even if history cannot load.
        setHistory([]);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load this ballot.',
      );
    } finally {
      setLoading(false);
    }
  }, [categoryId, pendingVotePersonSlug]);

  const refreshBallot = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadBallot();
    } finally {
      setRefreshing(false);
    }
  }, [loadBallot]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadBallot();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadBallot]);

  const handleSubmitVote = async () => {
    if (!category || !candidate || voteInFlight.current) return;

    const samePerson = existingVote?.person.id === candidate.id;

    if (samePerson) return;

    if (existingVote && !existingVote.canChange) {
      setActionError('Your seven-day vote lock is still active.');
      return;
    }

    voteInFlight.current = true;

    try {
      setSubmitting(true);
      setActionError(null);
      setSuccessMessage(null);

      const token = await authService.getAccessToken();

      if (!token) {
        throw new Error('Your anonymous session is unavailable.');
      }

      const changingVote = Boolean(existingVote);

      if (existingVote) {
        await votesApi.changeVote(
          token,
          category.id,
          candidate.id,
        );
      } else {
        await votesApi.createVote(
          token,
          category.id,
          candidate.id,
        );
      }

      // Refresh the server's ballot state after a successful request.
      const updatedVotes = await votesApi.getMyVotes(token);

      const updatedVote =
        updatedVotes.data.find(
          (vote) => vote.category.id === category.id,
        ) ?? null;

      setExistingVote(updatedVote);

      try {
        const updatedHistory = await votesApi.getHistory(token, 1, 5);
        setHistory(updatedHistory.data);
      } catch {
        // Do not turn a successful vote into a displayed failure.
      }

      setSuccessMessage(
        changingVote
          ? 'Your vote has been successfully changed.'
          : 'Your official vote has been successfully recorded.',
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Unable to submit your vote. Please try again.',
      );

      // Refresh the ballot in case another request changed it.
      try {
        const token = await authService.getAccessToken();

        if (token) {
          const response = await votesApi.getMyVotes(token);

          setExistingVote(
            response.data.find(
              (vote) => vote.category.id === category.id,
            ) ?? null,
          );
        }
      } catch {
        // Preserve the original submission error.
      }
    } finally {
      voteInFlight.current = false;
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AppScreen>
        <View style={styles.statusContainer}>
          <ActivityIndicator
            size="large"
            color={colors.textPrimary}
          />
          <AppText variant="bodySmall" tone="muted">
            Loading your ballot...
          </AppText>
        </View>
      </AppScreen>
    );
  }

  if (error || !category || !candidate) {
    return (
      <AppScreen>
        <EmptyState
          title="Ballot unavailable"
          description={error ?? 'The selected personality or category was not found.'}
          actionLabel="Try Again"
          onAction={() => {
            setLoading(true);
            setError(null);
            void loadBallot();
          }}
        />
      </AppScreen>
    );
  }

  const samePerson = existingVote?.person.id === candidate.id;
  const locked = Boolean(existingVote && !existingVote.canChange);
  const remainingDays = existingVote
    ? getRemainingDays(existingVote)
    : 0;

  const changeDate = existingVote
    ? new Date(existingVote.nextChangeAllowedAt).toLocaleString()
    : null;

  // A locked category must not expose the normal voting interface.
  if (locked && existingVote) {
    return (
      <AppScreen
        refreshing={refreshing}
        onRefresh={() => void refreshBallot()}
      >
        <View style={styles.lockedContainer}>
          <AppBadge
            label={`VOTING LOCKED · ${remainingDays}D LEFT`}
            tone="warning"
          />

          <AppText variant="display">
            Category locked
          </AppText>

          <AppText variant="body" tone="secondary">
            You have already voted in {category.name}. Your selection is
            protected by the 7-day voting rule. You can change it when
            the lock expires.
          </AppText>

          <AppCard
            variant="elevated"
            padding={20}
            style={styles.lockedCard}
          >
            <AppText variant="mono" tone="muted">
              YOUR CURRENT SELECTION
            </AppText>

            <AppText variant="title">
              {existingVote.person.name}
            </AppText>

            <AppText variant="bodySmall" tone="secondary">
              Category: {category.name}
            </AppText>

            <AppProgressBar
              progress={getLockProgress(existingVote)}
              height={9}
            />

            <View style={styles.lockedInfoRow}>
              <AppText variant="bodySmall" tone="secondary">
                Time remaining
              </AppText>

              <AppText variant="monoMedium">
                {formatRemainingTime(existingVote.nextChangeAllowedAt)}
              </AppText>
            </View>

            <View style={styles.lockedInfoRow}>
              <AppText variant="bodySmall" tone="secondary">
                Next change allowed
              </AppText>

              <AppText variant="caption">
                {new Date(
                  existingVote.nextChangeAllowedAt,
                ).toLocaleString()}
              </AppText>
            </View>
          </AppCard>

          <AppCard
            variant="muted"
            padding={18}
            style={styles.lockedCard}
          >
            <AppText variant="subheading">
              You can still vote elsewhere
            </AppText>

            <AppText variant="bodySmall" tone="secondary">
              Your voting lock applies only to {category.name}.
              Explore other categories and cast your vote there.
            </AppText>
          </AppCard>

          <AppButton
            title="Explore Other Categories →"
            fullWidth
            size="large"
            onPress={() => router.replace("/(tabs)/search")}
          />

          <AppButton
            title="Back to Profile"
            variant="secondary"
            fullWidth
            onPress={() => goBack()}
          />
        </View>
      </AppScreen>
    );
  }

  const actionDisabled =
    submitting || Boolean(samePerson || locked);

  const actionTitle = submitting
    ? 'Submitting Vote...'
    : samePerson
      ? 'Already Your Active Vote'
      : locked
        ? `Locked for ${remainingDays} More Days`
        : existingVote
          ? `Confirm Vote Change to ${candidate.name}`
          : `Confirm Vote for ${candidate.name}`;

  return (
    <AppScreen
      refreshing={refreshing}
      onRefresh={() => void refreshBallot()}
    >
      <View style={styles.container}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <AppButton
            title="← Back to Board"
            variant="secondary"
            size="small"
            onPress={() => goBack()}
          />

          <AppText variant="mono" tone="muted">
            YOUR VOTE
          </AppText>
        </View>

        {/* Heading */}
        <View style={styles.heading}>
          <AppText variant="mono" tone="muted">
            {category.name.toUpperCase()} CATEGORY
          </AppText>

          <AppText variant="display">
            {locked
              ? '7-Day Lock Active'
              : samePerson
                ? 'Your Active Vote'
                : existingVote
                  ? 'Change Category Vote'
                  : 'Confirm Your Vote'}
          </AppText>
        </View>

        {/* Candidate card */}
        <AppCard
          variant="elevated"
          padding={20}
          style={styles.candidateCard}
        >
          <View style={styles.candidateHeader}>
            <View
              style={[
                styles.candidateMonogram,
                { backgroundColor: colors.primary },
              ]}
            >
              <AppText
                variant="heading"
                style={{ color: colors.onPrimary }}
              >
                {candidate.name
                  .split(' ')
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </AppText>
            </View>

            <View style={styles.candidateDetails}>
              <AppText variant="mono" tone="muted">
                {samePerson ? 'YOUR ACTIVE SELECTION' : 'SELECTED CANDIDATE'}
              </AppText>

              <AppText variant="title">
                {candidate.name}
              </AppText>

              <AppText variant="bodySmall" tone="secondary">
                {candidate.bio ?? 'Personality in Public Choice.'}
              </AppText>
            </View>
          </View>

          {existingVote ? (
            <View
              style={[
                styles.voteInfo,
                { backgroundColor: colors.surfaceMuted },
              ]}
            >
              <View style={styles.infoRow}>
                <AppText variant="bodySmall" tone="secondary">
                  Current selection
                </AppText>

                <AppText variant="bodyMedium">
                  {existingVote.person.name}
                </AppText>
              </View>

              <View style={styles.infoRow}>
                <AppText variant="mono" tone="muted">
                  Last changed
                </AppText>

                <AppText variant="mono">
                  {new Date(existingVote.lastChangedAt).toLocaleDateString()}
                </AppText>
              </View>

              <View style={styles.infoRow}>
                <AppText variant="mono" tone="muted">
                  Next change allowed
                </AppText>

                <AppText variant="mono">
                  {changeDate}
                </AppText>
              </View>

              <AppProgressBar
                progress={getLockProgress(existingVote)}
                height={7}
              />

              <AppBadge
                label={
                  existingVote.canChange
                    ? 'CHANGE AVAILABLE'
                    : `LOCKED · ${remainingDays}D LEFT`
                }
                tone={existingVote.canChange ? 'success' : 'warning'}
              />
            </View>
          ) : (
            <View
              style={[
                styles.voteInfo,
                { backgroundColor: colors.surfaceMuted },
              ]}
            >
              <AppText variant="body">
                You currently have no active vote in {category.name}.
                Confirming assigns your single active vote to {candidate.name}.
              </AppText>
            </View>
          )}
        </AppCard>

        {/* Voting rules */}
        <AppCard
          variant="elevated"
          padding={19}
          style={styles.rulesCard}
        >
          <AppText variant="bodyMedium">
            PUBLIC CHOICE VOTING RULES
          </AppText>

          <View style={styles.rulesList}>
            <AppText variant="body" tone="secondary">
              • You can have one active vote in each category.
            </AppText>

            <AppText variant="body" tone="secondary">
              • Selection locks for 7 full days after casting vote.
            </AppText>

            <AppText variant="body" tone="secondary">
              • After 7 days, you can change your vote. Your new choice replaces the previous one.
            </AppText>
          </View>
        </AppCard>

        {/* Submission feedback */}
        {actionError ? (
          <View
            style={[
              styles.feedback,
              { backgroundColor: colors.surfaceMuted },
            ]}
          >
            <AppText variant="bodySmall" tone="secondary">
              {actionError}
            </AppText>
          </View>
        ) : null}

        {successMessage ? (
          <View
            style={[
              styles.feedback,
              { backgroundColor: colors.surfaceMuted },
            ]}
          >
            <AppBadge label="Vote Confirmed" tone="success" />
            <AppText variant="bodySmall" tone="secondary">
              {successMessage}
            </AppText>
          </View>
        ) : null}

        {/* Main action */}
        <AppButton
          title={actionTitle}
          fullWidth
          size="large"
          disabled={actionDisabled}
          loading={submitting}
          onPress={() => void handleSubmitVote()}
        />

        {/* Recent vote activity */}
        {history.length > 0 ? (
          <AppCard
            variant="muted"
            padding={18}
            style={styles.historyCard}
          >
            <AppText variant="bodyMedium">
              RECENT VOTE ACTIVITY
            </AppText>

            {history.map((item) => (
              <View key={item.id} style={styles.historyItem}>
                <View style={styles.historyDetails}>
                  <AppText variant="bodyMedium">
                    {item.action === 'CAST' ? 'Vote cast' : 'Vote changed'}
                  </AppText>

                  <AppText variant="caption" tone="muted">
                    {item.previousPersonName
                      ? `${item.previousPersonName} → ${item.newPersonName}`
                      : item.newPersonName}
                    {' · '}
                    {item.category.name}
                  </AppText>
                </View>

                <AppText variant="caption" tone="muted">
                  {new Date(item.changedAt).toLocaleDateString()}
                </AppText>
              </View>
            ))}
          </AppCard>
        ) : null}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  lockedContainer: {
    flex: 1,
    gap: 19,
    paddingTop: 25,
    paddingBottom: 80,
  },
  lockedCard: {
    borderRadius: 26,
    gap: 13,
  },
  lockedInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  container: {
    gap: 19,
    paddingBottom: 80,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  heading: {
    gap: 7,
  },
  candidateCard: {
    borderRadius: 30,
    gap: 20,
  },
  candidateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  candidateMonogram: {
    width: 72,
    height: 72,
    borderRadius: 23,
    justifyContent: 'center',
    alignItems: 'center',
  },
  candidateDetails: {
    flex: 1,
    gap: 5,
  },
  voteInfo: {
    padding: 16,
    borderRadius: 23,
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  rulesCard: {
    borderRadius: 25,
    gap: 12,
  },
  rulesList: {
    gap: 9,
  },
  feedback: {
    padding: 15,
    borderRadius: 19,
    gap: 9,
  },
  historyCard: {
    borderRadius: 25,
    gap: 14,
  },
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  historyDetails: {
    flex: 1,
    gap: 4,
  },
  statusContainer: {
    flex: 1,
    minHeight: 250,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
});
