import {
  Text as RNText,
  type TextProps,
  type TextStyle,
  type StyleProp,
  StyleSheet,
} from 'react-native';

import { typography } from '../../theme/typography';
import { useAppTheme } from '../../theme/ThemeProvider';

type TextVariant =
  | 'display'
  | 'title'
  | 'heading'
  | 'subheading'
  | 'body'
  | 'bodyMedium'
  | 'bodySmall'
  | 'caption'
  | 'mono'
  | 'monoMedium';

type TextTone = 'primary' | 'secondary' | 'muted' | 'inverse';

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  tone?: TextTone;
  style?: StyleProp<TextStyle>;
}

const variantStyles = StyleSheet.create({
  display: {
    fontFamily: typography.heading,
    fontSize: 36,
    lineHeight: 44,
    letterSpacing: -1.5,
  },
  title: {
    fontFamily: typography.heading,
    fontSize: 28,
    lineHeight: 36,
    letterSpacing: -0.8,
  },
  heading: {
    fontFamily: typography.headingSemiBold,
    fontSize: 22,
    lineHeight: 30,
  },
  subheading: {
    fontFamily: typography.headingSemiBold,
    fontSize: 18,
    lineHeight: 26,
  },
  body: {
    fontFamily: typography.body,
    fontSize: 15,
    lineHeight: 23,
  },
  bodyMedium: {
    fontFamily: typography.bodyMedium,
    fontSize: 15,
    lineHeight: 23,
  },
  bodySmall: {
    fontFamily: typography.body,
    fontSize: 13,
    lineHeight: 20,
  },
  caption: {
    fontFamily: typography.bodyMedium,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.3,
  },
  mono: {
    fontFamily: typography.mono,
    fontSize: 12,
    lineHeight: 18,
  },
  monoMedium: {
    fontFamily: typography.monoMedium,
    fontSize: 12,
    lineHeight: 18,
  },
});

const toneColors = {
  primary: 'textPrimary',
  secondary: 'textSecondary',
  muted: 'textMuted',
  inverse: 'onPrimary',
} as const;

export function AppText({
  variant = 'body',
  tone = 'primary',
  style,
  ...props
}: AppTextProps) {
  const { colors } = useAppTheme();

  return (
    <RNText
      {...props}
      style={[
        variantStyles[variant],
        { color: colors[toneColors[tone]] },
        style,
      ]}
    />
  );
}
