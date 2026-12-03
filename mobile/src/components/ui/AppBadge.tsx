import { View, StyleSheet, type ViewStyle } from 'react-native';
import { AppText } from './AppText';
import { useAppTheme } from '../../theme/ThemeProvider';

type Props = {
  label: string;
  tone?: 'default' | 'success' | 'warning' | 'danger';
  style?: ViewStyle;
};

export function AppBadge({
  label,
  tone = 'default',
  style,
}: Props) {
  const { colors } = useAppTheme();

  const palette = {
    default: { bg: colors.surfaceMuted, text: colors.textSecondary },
    success: { bg: colors.successBackground, text: colors.successText },
    warning: { bg: colors.warningBackground, text: colors.warningText },
    danger: { bg: colors.dangerBackground, text: colors.dangerText },
  }[tone];

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }, style]}>
      <AppText variant="caption" style={{ color: palette.text }}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
});
