
import { useState } from 'react';
import {
  TextInput,
  View,
  StyleSheet,
  type TextInputProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppText } from './AppText';
import { useAppTheme } from '../../theme/ThemeProvider';

type Props = TextInputProps & {
  label?: string;
  error?: string;
  containerStyle?: StyleProp<ViewStyle>;
};

export function AppInput({
  label,
  error,
  containerStyle,
  style,
  onFocus,
  onBlur,
  ...props
}: Props) {
  const { colors } = useAppTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={containerStyle}>
      {label ? (
        <AppText variant="bodySmall" tone="secondary" style={styles.label}>
          {label}
        </AppText>
      ) : null}

      <TextInput
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.textPrimary}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[
          styles.input,
          {
            color: colors.textPrimary,
            backgroundColor: focused
              ? colors.surfaceElevated
              : colors.surfaceMuted,
          },
          style,
        ]}
        {...props}
      />

      {error ? (
        <AppText
          variant="caption"
          style={[styles.error, { color: colors.dangerText }]}
        >
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    marginBottom: 8,
  },
  input: {
    minHeight: 50,
    borderWidth: 0,
    borderRadius: 17,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 14,
    fontFamily: 'Manrope_400Regular',
  },
  error: {
    marginTop: 6,
  },
});
