import { responsive } from './metrics';

export const spacing = {
  none: 0,
  xxs: responsive.spacing(4),
  xs: responsive.spacing(8),
  sm: responsive.spacing(12),
  md: responsive.spacing(16),
  lg: responsive.spacing(20),
  xl: responsive.spacing(24),
  xxl: responsive.spacing(32),
  xxxl: responsive.spacing(40),
  huge: responsive.spacing(48),
} as const;
