
import type { ComponentProps } from 'react';
import type { TabTriggerSlotProps } from 'expo-router/ui';

import { Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@react-native-vector-icons/ionicons';

import { AppText } from '../ui/AppText';
import { useAppTheme } from '../../theme/ThemeProvider';

type IconName = ComponentProps<typeof Ionicons>['name'];

type Props = TabTriggerSlotProps & {
  icon: IconName;
  activeIcon: IconName;
  label: string;
};

export function FloatingTabButton(props: Props) {
  const { colors } = useAppTheme();

  const {
    icon,
    activeIcon,
    label,
    isFocused,
    ref: slotRef,
    ...pressableProps
  } = props;

  // Expo Router's slot ref is not a React Native Pressable ref.
  void slotRef;

  return (
    <Pressable
      {...pressableProps}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: isFocused ? colors.primary : 'transparent',
          paddingHorizontal: isFocused ? 16 : 13,
          minWidth: isFocused ? 92 : 46,
          opacity: pressed ? 0.75 : 1,
        },
      ]}
    >
      <Ionicons
        name={isFocused ? activeIcon : icon}
        size={20}
        color={isFocused ? colors.onPrimary : colors.textMuted}
      />

      {isFocused ? (
        <AppText
          variant="caption"
          style={[styles.label, { color: colors.onPrimary }]}
        >
          {label}
        </AppText>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    borderRadius: 999,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
  },
  label: {
    fontSize: 10,
  },
});
