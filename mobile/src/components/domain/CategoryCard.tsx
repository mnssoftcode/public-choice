import { Pressable, View, StyleSheet } from 'react-native';
import { AppBadge } from '../ui/AppBadge';
import { AppCard } from '../ui/AppCard';
import { AppText } from '../ui/AppText';

type Props = {
  title: string;
  description?: string;
  totalVotes: number;
  participants?: number;
  tag?: string;
  communityCreated?: boolean;
  onPress?: () => void;
};

export function CategoryCard({
  title,
  description,
  totalVotes,
  participants,
  tag,
  communityCreated = false,
  onPress,
}: Props) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
    >
      <AppCard padding={16}>
        <View style={styles.header}>
          <AppText variant="heading" style={styles.title}>
            {title}
          </AppText>
          {tag ? <AppBadge label={tag} /> : null}
        </View>

        {description ? (
          <AppText
            variant="bodySmall"
            tone="secondary"
            style={styles.description}
          >
            {description}
          </AppText>
        ) : null}

        <View style={styles.footer}>
          <AppText variant="mono" tone="secondary">
            {totalVotes.toLocaleString()} votes
          </AppText>
          {participants !== undefined ? (
            <AppText variant="caption" tone="muted">
              {participants.toLocaleString()} participants
            </AppText>
          ) : null}
          {communityCreated ? (
            <AppBadge label="COMMUNITY" />
          ) : null}
        </View>
      </AppCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: {
    flex: 1,
  },
  description: {
    marginTop: 8,
  },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
  },
});
