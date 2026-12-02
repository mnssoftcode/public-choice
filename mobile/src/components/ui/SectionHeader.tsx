import { View, StyleSheet, type ViewStyle } from 'react-native';
import { AppText } from './AppText';

type Props = {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  style?: ViewStyle;
};

export function SectionHeader({
  title,
  subtitle,
  action,
  style,
}: Props) {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.textContainer}>
        <AppText variant="heading">{title}</AppText>
        {subtitle ? (
          <AppText variant="bodySmall" tone="secondary" style={styles.subtitle}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  textContainer: {
    flex: 1,
  },
  subtitle: {
    marginTop: 3,
  },
});
