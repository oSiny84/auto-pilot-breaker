import { COLORS } from '../utils/constants';

/** Shared design tokens (spec section 10). */
export const theme = {
  colors: COLORS,
  radius: { sm: 8, md: 12, lg: 16, pill: 999 },
  font: { xs: 12, sm: 13, md: 15, lg: 18, xl: 22, xxl: 28 },
  /** 4px spacing scale. */
  space: (n: number): number => n * 4,
} as const;

export { COLORS };
