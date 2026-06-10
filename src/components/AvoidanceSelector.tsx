import { AVOIDANCE_TYPES } from '../utils/constants';
import { Chip } from './Chip';

interface Props {
  value?: string;
  onChange: (value: string | undefined) => void;
}

export function AvoidanceSelector({ value, onChange }: Props) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {AVOIDANCE_TYPES.map((type) => (
        <Chip
          key={type}
          label={type}
          selected={value === type}
          onClick={() => onChange(value === type ? undefined : type)}
        />
      ))}
    </div>
  );
}
