import { View, StyleSheet, type ViewStyle } from 'react-native';
import { AppText } from '../ui/AppText';

type Props = {
  label: string;
  value: string | number;
  detail?: string;
  style?: ViewStyle;
};

export function StatItem({ label, value, detail, style }: Props) {
  return (
    <View style={[styles.container, style]}>
      <AppText variant="caption" tone="muted">
        {label.toUpperCase()}
      </AppText>
      <AppText variant="heading" style={styles.value}>
        {typeof value === 'number' ? value.toLocaleString() : value}
      </AppText>
      {detail ? (
        <AppText variant="caption" tone="secondary">
          {detail}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 4,
  },
  value: {
    marginTop: 2,
  },
});
