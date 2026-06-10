import type { Direction } from '../types';
import { DIRECTIONS } from '../utils/constants';
import { COLORS } from '../styles/theme';
import { Chip } from './Chip';

interface Props {
  value?: Direction;
  onChange: (value: Direction | undefined) => void;
}

const COLOR_BY_DIRECTION: Record<Direction, string> = {
  WANTED_LIFE: COLORS.success,
  HATED_LIFE: COLORS.danger,
  UNKNOWN: COLORS.subText,
};

export function DirectionSelector({ value, onChange }: Props) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {DIRECTIONS.map((option) => (
        <Chip
          key={option.value}
          label={option.label}
          selected={value === option.value}
          activeColor={COLOR_BY_DIRECTION[option.value]}
          onClick={() => onChange(value === option.value ? undefined : option.value)}
        />
      ))}
    </div>
  );
}
