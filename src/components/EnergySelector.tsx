import { ENERGY_MAX, ENERGY_MIN } from '../utils/constants';
import { COLORS, theme } from '../styles/theme';

interface Props {
  value?: number;
  onChange: (value: number) => void;
}

const LEVELS = Array.from(
  { length: ENERGY_MAX - ENERGY_MIN + 1 },
  (_, i) => ENERGY_MIN + i,
);

export function EnergySelector({ value, onChange }: Props) {
  return (
    <div>
      <div style={{ display: 'flex', gap: 8 }}>
        {LEVELS.map((level) => {
          const selected = value === level;
          return (
            <button
              key={level}
              type="button"
              onClick={() => onChange(level)}
              style={{
                flex: 1,
                height: 48,
                borderRadius: theme.radius.md,
                border: `1px solid ${selected ? COLORS.primary : COLORS.border}`,
                background: selected ? COLORS.primary : 'transparent',
                color: selected ? '#15171c' : COLORS.text,
                fontSize: theme.font.lg,
                fontWeight: 700,
                transition: 'all .12s ease',
              }}
            >
              {level}
            </button>
          );
        })}
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginTop: 6,
          fontSize: theme.font.xs,
          color: COLORS.subText,
        }}
      >
        <span>거의 없음</span>
        <span>가득함</span>
      </div>
    </div>
  );
}
