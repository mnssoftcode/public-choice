import { Pressable, View, StyleSheet } from 'react-native';
import { AppAvatar } from '../ui/AppAvatar';
import { AppBadge } from '../ui/AppBadge';
import { AppButton } from '../ui/AppButton';
import { AppCard } from '../ui/AppCard';
import { AppProgressBar } from '../ui/AppProgressBar';
import { AppText } from '../ui/AppText';

type Props = {
  rank: number;
  name: string;
  imageUrl?: string | null;
  subtitle?: string;
  voteCount: number;
  movement?: number;
  voteShare?: number;
  isCurrentVote?: boolean;
  onPress?: () => void;
  onVote?: () => void;
  voteButtonLabel?: string;
};

export function PersonRow({
  rank,
  name,
  imageUrl,
  subtitle,
  voteCount,
  movement,
  voteShare,
  isCurrentVote = false,
  onPress,
  onVote,
  voteButtonLabel,
}: Props) {
  const movementLabel =
    movement === undefined
      ? null
      : movement > 0
        ? `↑ ${movement}`
        : movement < 0
          ? `↓ ${Math.abs(movement)}`
          : '—';

  return (
    <AppCard padding={14}>
      <View style={styles.row}>
        <Pressable
          disabled={!onPress}
          onPress={onPress}
          style={styles.person}
          accessibilityRole={onPress ? 'button' : undefined}
        >
          <View style={styles.rank}>
            <AppText variant="monoMedium">
              {String(rank).padStart(2, '0')}
            </AppText>
            {movementLabel ? (
              <AppText variant="caption" tone="muted">
                {movementLabel}
              </AppText>
            ) : null}
          </View>

          <AppAvatar name={name} imageUrl={imageUrl} size={42} />

          <View style={styles.details}>
            <View style={styles.nameLine}>
              <AppText variant="bodyMedium" numberOfLines={1}>
                {name}
              </AppText>
              {isCurrentVote ? (
                <AppBadge label="YOUR VOTE" />
              ) : null}
            </View>
            {subtitle ? (
              <AppText variant="caption" tone="muted" numberOfLines={1}>
                {subtitle}
              </AppText>
            ) : (
              <AppText variant="mono" tone="secondary">
                {voteCount.toLocaleString()} votes
              </AppText>
            )}
          </View>
        </Pressable>

        {onVote ? (
          <AppButton
            title={voteButtonLabel ?? (isCurrentVote ? 'Voted' : 'Vote')}
            size="small"
            variant={isCurrentVote ? 'secondary' : 'primary'}
            onPress={onVote}
          />
        ) : null}
      </View>

      {voteShare !== undefined ? (
        <AppProgressBar progress={voteShare} style={styles.progress} />
      ) : null}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  person: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rank: {
    width: 28,
    alignItems: 'center',
  },
  details: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  progress: {
    marginTop: 12,
  },
});
