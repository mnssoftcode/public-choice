import {
  scale,
  verticalScale,
  moderateScale,
  moderateVerticalScale,
} from 'react-native-size-matters';

/**
 * Public Choice responsive sizing system.
 *
 * Horizontal dimensions: scale()
 * Vertical dimensions: verticalScale()
 * General UI dimensions: moderateScale()
 *
 * Prefer Flexbox for layouts instead of fixed dimensions.
 */

export const responsive = {
  // Direct scaling
  width: scale,
  height: verticalScale,

  // Moderate scaling
  moderate: (size: number, factor = 0.25) =>
    moderateScale(size, factor),

  moderateVertical: (size: number, factor = 0.25) =>
    moderateVerticalScale(size, factor),

  // Design-specific helpers
  font: (size: number) => moderateScale(size, 0.2),

  spacing: (size: number) => moderateScale(size, 0.25),

  radius: (size: number) => moderateScale(size, 0.2),

  icon: (size: number) => moderateScale(size, 0.25),
} as const;
