import type { ReactNode } from 'react';
import { COLORS, theme } from '../styles/theme';

interface Props {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}

export function PageHeader({ title, subtitle, right }: Props) {
  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: 12,
        padding: '20px 16px 12px',
      }}
    >
      <div>
        <h1 style={{ margin: 0, fontSize: theme.font.xl, fontWeight: 800 }}>{title}</h1>
        {subtitle && (
          <div style={{ color: COLORS.subText, fontSize: theme.font.sm, marginTop: 4 }}>
            {subtitle}
          </div>
        )}
      </div>
      {right}
    </header>
  );
}
