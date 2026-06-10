import { NavLink } from 'react-router-dom';
import { COLORS, theme } from '../styles/theme';

const ITEMS: { to: string; label: string; icon: string; end?: boolean }[] = [
  { to: '/', label: '홈', icon: '🏠', end: true },
  { to: '/history', label: '기록', icon: '📜' },
  { to: '/stats', label: '통계', icon: '📊' },
  { to: '/export', label: '내보내기', icon: '📤' },
  { to: '/settings', label: '설정', icon: '⚙️' },
];

export function BottomNav() {
  return (
    <nav
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        background: 'rgba(15,17,21,0.92)',
        backdropFilter: 'blur(10px)',
        borderTop: `1px solid ${COLORS.border}`,
      }}
    >
      <div
        style={{
          maxWidth: 720,
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: `repeat(${ITEMS.length}, 1fr)`,
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        {ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            style={({ isActive }) => ({
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 3,
              padding: '10px 4px',
              fontSize: theme.font.xs,
              color: isActive ? COLORS.primary : COLORS.subText,
              fontWeight: isActive ? 700 : 500,
            })}
          >
            <span style={{ fontSize: 20, lineHeight: 1 }}>{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
