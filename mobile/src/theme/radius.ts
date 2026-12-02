import { responsive } from './metrics';

export const radius = {
  none: 0,
  xs: responsive.radius(4),
  sm: responsive.radius(8),
  md: responsive.radius(12),
  lg: responsive.radius(16),
  xl: responsive.radius(20),
  xxl: responsive.radius(24),
  full: 999,
} as const;
