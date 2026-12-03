import { View, StyleSheet } from 'react-native';
import { AppBadge } from '../ui/AppBadge';
import { AppCard } from '../ui/AppCard';
import { AppText } from '../ui/AppText';
import { useAppTheme } from '../../theme/ThemeProvider';

type IdentityStatus = 'active' | 'initializing' | 'inactive';

type Props = {
  maskedIdentity: string;
  status: IdentityStatus;
  description?: string;
};

const statusConfig = {
  active: { label: 'ACTIVE', tone: 'success' as const },
  initializing: { label: 'SETTING UP', tone: 'warning' as const },
  inactive: { label: 'INACTIVE', tone: 'danger' as const },
};

export function AnonymousIdentityCard({
  maskedIdentity,
  status,
  description,
}: Props) {
  const { colors } = useAppTheme();
  const config = statusConfig[status];

  return (
    <AppCard padding={18}>
      <View style={styles.header}>
        <AppText variant="caption" tone="secondary">
          ANONYMOUS IDENTITY
        </AppText>
        <AppBadge label={config.label} tone={config.tone} />
      </View>

      <View style={[styles.identity, { backgroundColor: colors.inset }]}>
        <AppText variant="monoMedium">{maskedIdentity}</AppText>
      </View>

      <AppText variant="bodySmall" tone="secondary">
        {description ??
          'Your account uses an anonymous identity. No email or phone number is required.'}
      </AppText>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  identity: {
    padding: 13,
    borderRadius: 12,
    marginVertical: 14,
  },
});
