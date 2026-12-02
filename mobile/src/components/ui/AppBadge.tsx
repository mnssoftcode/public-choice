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
    success: { bg: '#E8F5E9', text: '#256D35' },
    warning: { bg: '#FFF4DB', text: '#8A5A00' },
    danger: { bg: '#FDECEC', text: '#A12626' },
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
