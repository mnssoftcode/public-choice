import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type PressableProps,
  type ViewStyle,
} from "react-native";
import { AppText } from "./AppText";
import { useAppTheme } from "../../theme/ThemeProvider";

type Props = PressableProps & {
  title: string;
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "small" | "medium" | "large";
  loading?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
};

export function AppButton({
  title,
  variant = "primary",
  size = "medium",
  loading = false,
  fullWidth = false,
  disabled,
  style,
  ...props
}: Props) {
  const { colors } = useAppTheme();
  const isDisabled = disabled || loading;

  const backgroundColor = {
    primary: colors.primary,
    secondary: colors.surfaceMuted,
    outline: colors.surfaceMuted,
    ghost: "transparent",
  }[variant];

  const textColor = {
    primary: colors.onPrimary,
    secondary: colors.textPrimary,
    outline: colors.textPrimary,
    ghost: colors.textSecondary,
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor,
          borderColor:
            variant === "outline" ? colors.borderStrong : "transparent",
          borderWidth: variant === "outline" ? 1 : 0,
          minHeight: size === "small" ? 38 : size === "large" ? 54 : 46,
          paddingHorizontal: size === "small" ? 14 : 22,
          opacity: isDisabled ? 0.45 : pressed ? 0.78 : 1,
          alignSelf: fullWidth ? "stretch" : "flex-start",
        },
        style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <AppText variant="bodyMedium" style={{ color: textColor }}>
          {title}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
});
