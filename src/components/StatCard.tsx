import type { ReactNode } from 'react';
import { COLORS, theme } from '../styles/theme';

interface Props {
  title: string;
  value?: ReactNode;
  subtitle?: string;
  accent?: string;
  children?: ReactNode;
}

export function StatCard({ title, value, subtitle, accent = COLORS.primary, children }: Props) {
  return (
    <div
      style={{
        background: COLORS.card,
        border: `1px solid ${COLORS.border}`,
        borderRadius: theme.radius.lg,
        padding: 16,
      }}
    >
      <div style={{ fontSize: theme.font.sm, color: COLORS.subText, marginBottom: 6 }}>
        {title}
      </div>
      {value !== undefined && (
        <div style={{ fontSize: theme.font.xxl, fontWeight: 800, color: accent, lineHeight: 1.1 }}>
          {value}
        </div>
      )}
      {subtitle && (
        <div style={{ fontSize: theme.font.sm, color: COLORS.subText, marginTop: 4 }}>
          {subtitle}
        </div>
      )}
      {children && <div style={{ marginTop: value !== undefined ? 12 : 4 }}>{children}</div>}
    </div>
  );
}

/** Simple horizontal bar used inside stat cards. */
export function StatBar({
  label,
  count,
  max,
  color = COLORS.primary,
}: {
  label: string;
  count: number;
  max: number;
  color?: string;
}) {
  const pct = max > 0 ? Math.round((count / max) * 100) : 0;
  return (
    <div style={{ marginBottom: 10 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: theme.font.sm,
          marginBottom: 4,
        }}
      >
        <span style={{ color: COLORS.text }}>{label}</span>
        <span style={{ color: COLORS.subText }}>{count}</span>
      </div>
      <div
        style={{
          height: 8,
          borderRadius: 999,
          background: COLORS.cardAlt,
          overflow: 'hidden',
        }}
      >
        <div style={{ width: `${pct}%`, height: '100%', background: color }} />
      </div>
    </div>
  );
}
