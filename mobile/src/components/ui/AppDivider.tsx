import { View, StyleSheet, type ViewStyle } from 'react-native';
import { useAppTheme } from '../../theme/ThemeProvider';

type Props = {
  inset?: number;
  style?: ViewStyle;
};

export function AppDivider({ inset = 0, style }: Props) {
  const { colors } = useAppTheme();

  return (
    <View
      style={[
        styles.divider,
        { backgroundColor: colors.border, marginHorizontal: inset },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  divider: {
    height: StyleSheet.hairlineWidth,
  },
});
