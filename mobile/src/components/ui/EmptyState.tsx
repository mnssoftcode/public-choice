import { View, StyleSheet, type ViewStyle } from 'react-native';
import { AppText } from './AppText';
import { AppButton } from './AppButton';

type Props = {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: ViewStyle;
};

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  style,
}: Props) {
  return (
    <View style={[styles.container, style]}>
      <AppText variant="heading">{title}</AppText>
      {description ? (
        <AppText
          variant="bodySmall"
          tone="secondary"
          style={styles.description}
        >
          {description}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <AppButton
          title={actionLabel}
          variant="outline"
          size="small"
          onPress={onAction}
          style={styles.action}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  description: {
    textAlign: 'center',
    marginTop: 8,
  },
  action: {
    marginTop: 18,
  },
});
