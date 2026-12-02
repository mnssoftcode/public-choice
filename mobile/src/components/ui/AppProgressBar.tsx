import { View, StyleSheet, type ViewStyle } from 'react-native';
import { useAppTheme } from '../../theme/ThemeProvider';

type Props = {
  progress: number;
  height?: number;
  style?: ViewStyle;
};

export function AppProgressBar({
  progress,
  height = 5,
  style,
}: Props) {
  const { colors } = useAppTheme();
  const boundedProgress = Math.max(0, Math.min(100, progress));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: boundedProgress }}
      style={[
        styles.track,
        { height, backgroundColor: colors.progressTrack },
        style,
      ]}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${boundedProgress}%`,
            backgroundColor: colors.progressFill,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
    borderRadius: 999,
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
});
