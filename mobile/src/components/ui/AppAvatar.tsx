import { useState } from 'react';
import {
  Image,
  View,
  StyleSheet,
  type ViewStyle,
} from 'react-native';

import { AppText } from './AppText';
import { useAppTheme } from '../../theme/ThemeProvider';

type Props = {
  name: string;
  imageUrl?: string | null;
  size?: number;
  style?: ViewStyle;
};

export function AppAvatar({
  name,
  imageUrl,
  size = 44,
  style,
}: Props) {
  const { colors } = useAppTheme();
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  const showImage = Boolean(imageUrl) && failedImageUrl !== imageUrl;

  return (
    <View
      accessibilityLabel={`${name} avatar`}
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.surfaceMuted,
        },
        style,
      ]}
    >
      {showImage ? (
        <Image
          source={{ uri: imageUrl! }}
          style={styles.image}
          resizeMode="cover"
          accessibilityLabel={`${name} profile photo`}
          onError={() => setFailedImageUrl(imageUrl ?? null)}
        />
      ) : (
        <AppText
          variant="bodyMedium"
          style={{
            color: colors.textPrimary,
            fontSize: size * 0.32,
          }}
        >
          {initials || '?'}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});