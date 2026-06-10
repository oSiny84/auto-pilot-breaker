import { COLORS } from '../styles/theme';

interface Props {
  label?: string;
}

export function Loading({ label = '불러오는 중…' }: Props) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 14,
        padding: '64px 24px',
        color: COLORS.subText,
      }}
    >
      <div
        style={{
          width: 28,
          height: 28,
          borderRadius: '50%',
          border: `3px solid ${COLORS.border}`,
          borderTopColor: COLORS.primary,
          animation: 'apb-spin 0.8s linear infinite',
        }}
      />
      <span style={{ fontSize: 13 }}>{label}</span>
    </div>
  );
}
