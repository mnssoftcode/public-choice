import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@react-native-vector-icons/ionicons';

import { AppScreen } from '../../components/ui/AppScreen';
import { AppText } from '../../components/ui/AppText';
import { AppCard } from '../../components/ui/AppCard';
import { AppBadge } from '../../components/ui/AppBadge';
import { AppChip } from '../../components/ui/AppChip';
import { AppButton } from '../../components/ui/AppButton';
import { EmptyState } from '../../components/ui/EmptyState';
import { AppAvatar } from '../../components/ui/AppAvatar';
import { authService } from '../../services/auth/authService';
import { votesApi, type MyVote, type VoteHistoryItem } from '../../services/api/votes';
import type { Pagination } from '../../services/api/categories';
import { useAppTheme } from '../../theme/ThemeProvider';
import { useGoBack } from '../../navigation/useGoBack';

type VoteTab = 'active' | 'history';
const PAGE_SIZE = 20;

function getActiveVoteStatus(vote: MyVote) {
  if (vote.category.status !== 'ACTIVE') {
    return { label: 'Category unavailable', tone: 'warning' as const, detail: 'This category is currently inactive.' };
  }
  if (vote.canChange) {
    return { label: 'Change available', tone: 'success' as const, detail: 'You can choose a different person now.' };
  }
  const remainingMs = Math.max(0, new Date(vote.nextChangeAllowedAt).getTime() - Date.now());
  const remainingDays = Math.ceil(remainingMs / 86_400_000);
  return {
    label: 'Change locked',
    tone: 'warning' as const,
    detail: `You can change this vote in ${remainingDays} day${remainingDays === 1 ? '' : 's'}.`,
  };
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString();
}

export function VotesScreen() {
  const router = useRouter();
  const goBack = useGoBack('/(tabs)/identity');
  const { colors } = useAppTheme();
  const [tab, setTab] = useState<VoteTab>('active');
  const [activeVotes, setActiveVotes] = useState<MyVote[]>([]);
  const [history, setHistory] = useState<VoteHistoryItem[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadVotes = useCallback(async (refresh = false) => {
    if (!refresh) setLoading(true);
    setError(null);
    try {
      const token = await authService.getAccessToken();
      if (!token) throw new Error('Your anonymous session is unavailable.');
      const [activeResult, historyResult] = await Promise.allSettled([
        votesApi.getMyVotes(token),
        votesApi.getHistory(token, 1, PAGE_SIZE),
      ]);

      const loadErrors: string[] = [];
      if (activeResult.status === 'fulfilled') {
        setActiveVotes(activeResult.value.data);
      } else {
        loadErrors.push('Active ballots could not be loaded.');
      }

      if (historyResult.status === 'fulfilled') {
        setHistory(historyResult.value.data);
        setPagination(historyResult.value.pagination);
      } else {
        loadErrors.push('Vote history could not be loaded.');
      }

      setError(loadErrors.length ? loadErrors.join(' ') : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We couldn’t load your votes. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void loadVotes(), 0);
    return () => clearTimeout(timer);
  }, [loadVotes]);

  const refresh = () => {
    setRefreshing(true);
    void loadVotes(true);
  };

  const loadMoreHistory = async () => {
    if (!pagination || pagination.page >= pagination.totalPages || loadingMore) return;
    setLoadingMore(true);
    try {
      const token = await authService.getAccessToken();
      if (!token) throw new Error('Your anonymous session is unavailable.');
      const response = await votesApi.getHistory(token, pagination.page + 1, PAGE_SIZE);
      setHistory((current) => [...current, ...response.data]);
      setPagination(response.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Couldn’t load more vote history.');
    } finally {
      setLoadingMore(false);
    }
  };

  const openVote = (vote: MyVote) => {
    router.push({
      pathname: '/voting/[categoryId]',
      params: { categoryId: vote.category.slug, pendingVotePersonSlug: vote.person.slug },
    });
  };

  return (
    <AppScreen refreshing={refreshing} onRefresh={refresh}>
      <View style={styles.container}>
        <Pressable onPress={() => goBack()} style={styles.back}>
          <Ionicons name="arrow-back" size={19} color={colors.textSecondary} />
          <AppText variant="bodySmall" tone="secondary">Back</AppText>
        </Pressable>

        <View style={styles.heading}>
          <AppText variant="display">Your Votes</AppText>
          <AppText variant="bodySmall" tone="secondary">
            See your current choices and review how your votes have changed over time.
          </AppText>
        </View>

        <View style={styles.tabs}>
          <AppChip label={`Active ballots (${activeVotes.length})`} selected={tab === 'active'} onPress={() => setTab('active')} />
          <AppChip label="Vote history" selected={tab === 'history'} onPress={() => setTab('history')} />
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : error && activeVotes.length === 0 && history.length === 0 ? (
          <EmptyState title="Your votes didn’t load" description={error} actionLabel="Try again" onAction={() => void loadVotes()} />
        ) : tab === 'active' ? (
          activeVotes.length === 0 ? (
            <EmptyState
              title="No active votes yet"
              description="When you vote in a category, your current choice and change date will appear here."
              actionLabel="Explore Categories"
              onAction={() => router.push('/categories')}
            />
          ) : (
            <View style={styles.list}>
              {activeVotes.map((vote) => {
                const status = getActiveVoteStatus(vote);
                return (
                  <Pressable key={vote.id} onPress={() => openVote(vote)}>
                    <AppCard padding={15} style={styles.voteCard}>
                      <View style={styles.voteTop}>
                        <View style={styles.personRow}>
                          <AppAvatar name={vote.person.name} imageUrl={vote.person.imageUrl} size={46} />
                          <View style={styles.personInfo}>
                            <AppText variant="bodyMedium" numberOfLines={1}>{vote.person.name}</AppText>
                            <AppText variant="caption" tone="muted">{vote.category.name}</AppText>
                          </View>
                        </View>
                        <AppBadge label={status.label} tone={status.tone} />
                      </View>
                      <AppText variant="bodySmall" tone="secondary">{status.detail}</AppText>
                      <View style={styles.voteFooter}>
                        <AppText variant="caption" tone="muted">Next change: {formatDate(vote.nextChangeAllowedAt)}</AppText>
                        <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
                      </View>
                    </AppCard>
                  </Pressable>
                );
              })}
            </View>
          )
        ) : history.length === 0 ? (
          <EmptyState
            title="No vote history yet"
            description="Your past votes and vote changes will appear here."
            actionLabel="Explore Categories"
            onAction={() => router.push('/categories')}
          />
        ) : (
          <View style={styles.list}>
            {history.map((item) => (
              <AppCard key={item.id} padding={15} style={styles.historyCard}>
                <View style={styles.historyTop}>
                  <AppText variant="bodyMedium">{item.action === 'CAST' ? 'Vote cast' : 'Vote changed'}</AppText>
                  <AppBadge label={item.action === 'CAST' ? 'NEW VOTE' : 'UPDATED'} tone={item.action === 'CAST' ? 'success' : 'default'} />
                </View>
                <AppText variant="bodySmall" tone="secondary">{item.category.name}</AppText>
                {item.action === 'CHANGE' && item.previousPersonName ? (
                  <AppText variant="bodySmall">{item.previousPersonName} <AppText variant="bodySmall" tone="muted">→</AppText> {item.newPersonName}</AppText>
                ) : (
                  <AppText variant="bodySmall">You voted for {item.newPersonName}.</AppText>
                )}
                <AppText variant="caption" tone="muted">{formatDate(item.changedAt)}</AppText>
              </AppCard>
            ))}
            {pagination && pagination.page < pagination.totalPages ? (
              <AppButton title={loadingMore ? 'Loading...' : 'Load More History'} variant="secondary" fullWidth loading={loadingMore} disabled={loadingMore} onPress={loadMoreHistory} />
            ) : null}
          </View>
        )}

        {error && (activeVotes.length > 0 || history.length > 0) ? (
          <AppText variant="caption" tone="secondary">{error}</AppText>
        ) : null}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 18, paddingBottom: 48 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', paddingVertical: 5 },
  heading: { gap: 6 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  list: { gap: 10 },
  voteCard: { gap: 12, borderRadius: 21 },
  voteTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  personRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0 },
  personInfo: { flex: 1, minWidth: 0, gap: 3 },
  voteFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  historyCard: { gap: 8, borderRadius: 20 },
  historyTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  loader: { marginTop: 34 },
});
