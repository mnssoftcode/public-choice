
import { View, StyleSheet, type ViewProps } from 'react-native';
import { useAppTheme } from '../../theme/ThemeProvider';

type Props = ViewProps & {
  variant?: 'default' | 'elevated' | 'muted';
  padding?: number;
};

export function AppCard({
  children,
  variant = 'default',
  padding = 16,
  style,
  ...props
}: Props) {
  const { colors } = useAppTheme();

  const backgroundColor = {
    default: colors.surface,
    elevated: colors.surfaceElevated,
    muted: colors.surfaceMuted,
  }[variant];

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor,
          padding,
          shadowColor: colors.shadow,
        },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 0,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.045,
    shadowRadius: 20,
    elevation: 2,
  },
});
