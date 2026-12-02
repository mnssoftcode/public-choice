import { View, StyleSheet } from 'react-native';
import { AppBadge } from '../ui/AppBadge';
import { AppButton } from '../ui/AppButton';
import { AppCard } from '../ui/AppCard';
import { AppProgressBar } from '../ui/AppProgressBar';
import { AppText } from '../ui/AppText';

type VoteStatus = 'available' | 'locked' | 'change-eligible';

type Props = {
  status: VoteStatus;
  selectedPerson?: string;
  daysRemaining?: number;
  lockProgress?: number;
  onAction?: () => void;
  actionLabel?: string;
};

const statusConfig = {
  available: {
    title: 'Vote available',
    description: 'Choose a person to cast your vote in this category.',
    badge: 'AVAILABLE',
    tone: 'success' as const,
  },
  locked: {
    title: '7-day vote lock active',
    description: 'Your current selection is temporarily locked.',
    badge: 'LOCKED',
    tone: 'warning' as const,
  },
  'change-eligible': {
    title: 'Vote change available',
    description: 'Your seven-day lock period has ended.',
    badge: 'CHANGE AVAILABLE',
    tone: 'success' as const,
  },
};

export function VoteStatusCard({
  status,
  selectedPerson,
  daysRemaining,
  lockProgress,
  onAction,
  actionLabel,
}: Props) {
  const config = statusConfig[status];

  return (
    <AppCard padding={16}>
      <View style={styles.header}>
        <AppText variant="subheading">{config.title}</AppText>
        <AppBadge label={config.badge} tone={config.tone} />
      </View>

      <AppText variant="bodySmall" tone="secondary" style={styles.description}>
        {config.description}
      </AppText>

      {selectedPerson ? (
        <View style={styles.selected}>
          <AppText variant="caption" tone="muted">
            ACTIVE VOTE
          </AppText>
          <AppText variant="bodyMedium">{selectedPerson}</AppText>
        </View>
      ) : null}

      {status === 'locked' && daysRemaining !== undefined ? (
        <View style={styles.lockInfo}>
          <AppText variant="mono">
            {daysRemaining} day{daysRemaining === 1 ? '' : 's'} remaining
          </AppText>
          {lockProgress !== undefined ? (
            <AppProgressBar progress={lockProgress} />
          ) : null}
        </View>
      ) : null}

      {onAction && actionLabel ? (
        <AppButton
          title={actionLabel}
          variant="outline"
          fullWidth
          onPress={onAction}
          style={styles.action}
        />
      ) : null}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  description: {
    marginTop: 7,
  },
  selected: {
    marginTop: 14,
    gap: 4,
  },
  lockInfo: {
    marginTop: 14,
    gap: 9,
  },
  action: {
    marginTop: 16,
  },
});
