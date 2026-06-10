import { EMOTIONS, POSITIVE_EMOTIONS } from '../utils/constants';
import { COLORS } from '../styles/theme';
import { Chip } from './Chip';

interface Props {
  value?: string;
  onChange: (value: string | undefined) => void;
}

export function EmotionSelector({ value, onChange }: Props) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {EMOTIONS.map((emotion) => (
        <Chip
          key={emotion}
          label={emotion}
          selected={value === emotion}
          activeColor={POSITIVE_EMOTIONS.includes(emotion) ? COLORS.success : COLORS.primary}
          onClick={() => onChange(value === emotion ? undefined : emotion)}
        />
      ))}
    </div>
  );
}
