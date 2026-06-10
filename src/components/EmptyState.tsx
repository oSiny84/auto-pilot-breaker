import type { ReactNode } from 'react';
import { COLORS, theme } from '../styles/theme';

interface Props {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon = '🗒️', title, description, action }: Props) {
  return (
    <div style={{ textAlign: 'center', padding: '56px 24px', color: COLORS.subText }}>
      <div style={{ fontSize: 40, marginBottom: 14 }}>{icon}</div>
      <div
        style={{
          color: COLORS.text,
          fontSize: theme.font.lg,
          fontWeight: 600,
          marginBottom: 8,
        }}
      >
        {title}
      </div>
      {description && (
        <div
          style={{
            fontSize: theme.font.sm,
            lineHeight: 1.7,
            maxWidth: 340,
            margin: '0 auto',
          }}
        >
          {description}
        </div>
      )}
      {action && <div style={{ marginTop: 22 }}>{action}</div>}
    </div>
  );
}
