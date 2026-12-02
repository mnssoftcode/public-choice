
import {
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppText } from './AppText';
import { useAppTheme } from '../../theme/ThemeProvider';

type Props = Omit<PressableProps, 'style'> & {
  label: string;
  selected?: boolean;
  size?: 'small' | 'medium';
  style?: StyleProp<ViewStyle>;
};

export function AppChip({
  label,
  selected = false,
  size = 'medium',
  style,
  ...props
}: Props) {
  const { colors } = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected
            ? colors.primary
            : colors.surfaceMuted,
          paddingHorizontal: size === 'small' ? 12 : 16,
          paddingVertical: size === 'small' ? 7 : 10,
          opacity: pressed ? 0.75 : 1,
        },
        style,
      ]}
      {...props}
    >
      <AppText
        variant="bodySmall"
        style={{
          color: selected ? colors.onPrimary : colors.textSecondary,
        }}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: 999,
    borderWidth: 0,
    alignSelf: 'flex-start',
  },
});
