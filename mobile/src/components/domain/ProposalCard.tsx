import { View, StyleSheet } from 'react-native';
import { AppBadge } from '../ui/AppBadge';
import { AppButton } from '../ui/AppButton';
import { AppCard } from '../ui/AppCard';
import { AppProgressBar } from '../ui/AppProgressBar';
import { AppText } from '../ui/AppText';

type ProposalType = 'person' | 'category';

type Props = {
  title: string;
  description?: string;
  type: ProposalType;
  supportCount: number;
  supportThreshold: number;
  supportedByUser?: boolean;
  published?: boolean;
  onSupport?: () => void;
};

export function ProposalCard({
  title,
  description,
  type,
  supportCount,
  supportThreshold,
  supportedByUser = false,
  published = false,
  onSupport,
}: Props) {
  const progress =
    supportThreshold > 0
      ? Math.min(100, (supportCount / supportThreshold) * 100)
      : 0;

  const thresholdReached = supportCount >= supportThreshold;

  return (
    <AppCard padding={16}>
      <View style={styles.header}>
        <AppBadge label={type === 'person' ? 'PERSON' : 'CATEGORY'} />
        {published ? (
          <AppBadge label="PUBLISHED" tone="success" />
        ) : thresholdReached ? (
          <AppBadge label="THRESHOLD REACHED" tone="success" />
        ) : (
          <AppBadge label="IN REVIEW" />
        )}
      </View>

      <AppText variant="heading" style={styles.title}>
        {title}
      </AppText>

      {description ? (
        <AppText variant="bodySmall" tone="secondary">
          {description}
        </AppText>
      ) : null}

      <View style={styles.progressHeader}>
        <AppText variant="caption" tone="secondary">
          COMMUNITY SUPPORT
        </AppText>
        <AppText variant="mono">
          {supportCount.toLocaleString()} / {supportThreshold.toLocaleString()}
        </AppText>
      </View>

      <AppProgressBar progress={progress} />

      {onSupport && !published ? (
        <AppButton
          title={supportedByUser ? 'Supported' : 'Support proposal'}
          variant={supportedByUser ? 'secondary' : 'primary'}
          fullWidth
          disabled={supportedByUser}
          onPress={onSupport}
          style={styles.button}
        />
      ) : null}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  title: {
    marginTop: 14,
    marginBottom: 6,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginTop: 18,
    marginBottom: 9,
  },
  button: {
    marginTop: 16,
  },
});
