import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react';
import { COLORS, theme } from '../styles/theme';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  fullWidth?: boolean;
  children: ReactNode;
}

const base: CSSProperties = {
  borderRadius: theme.radius.md,
  padding: '12px 16px',
  fontSize: theme.font.md,
  fontWeight: 600,
  border: '1px solid transparent',
  lineHeight: 1.2,
  transition: 'opacity .15s ease, background .15s ease',
};

const variants: Record<Variant, CSSProperties> = {
  primary: { background: COLORS.primary, color: '#15171c' },
  secondary: {
    background: COLORS.cardAlt,
    color: COLORS.text,
    border: `1px solid ${COLORS.border}`,
  },
  danger: {
    background: 'transparent',
    color: COLORS.danger,
    border: `1px solid ${COLORS.danger}`,
  },
  ghost: { background: 'transparent', color: COLORS.subText },
};

export function AppButton({
  variant = 'primary',
  fullWidth,
  style,
  disabled,
  children,
  ...rest
}: Props) {
  return (
    <button
      disabled={disabled}
      style={{
        ...base,
        ...variants[variant],
        width: fullWidth ? '100%' : undefined,
        opacity: disabled ? 0.45 : 1,
        cursor: disabled ? 'not-allowed' : 'pointer',
        ...style,
      }}
      {...rest}
    >
      {children}
    </button>
  );
}
