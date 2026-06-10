import type { Entry, Question } from '../types';
import { COLORS, theme } from '../styles/theme';
import { DIRECTION_SHORT } from '../utils/constants';
import { isTimePast } from '../utils/date';

interface Props {
  question: Question;
  entry?: Entry;
  onClick: () => void;
}

export function QuestionCard({ question, entry, onClick }: Props) {
  const answered = !!entry;
  const disabled = !question.enabled;
  const overdue = !answered && !disabled && isTimePast(question.time);

  let borderColor = COLORS.border;
  if (answered) borderColor = COLORS.success + '55';
  else if (overdue) borderColor = COLORS.warning + '66';

  const status = disabled
    ? { label: '비활성', color: COLORS.subText }
    : answered
      ? { label: '✓ 완료', color: COLORS.success }
      : overdue
        ? { label: '⏰ 미답변', color: COLORS.warning }
        : { label: '예정', color: COLORS.subText };

  return (
    <button
      type="button"
      onClick={onClick}
      className="apb-fade-in"
      style={{
        textAlign: 'left',
        width: '100%',
        display: 'block',
        background: COLORS.card,
        border: `1px solid ${borderColor}`,
        borderRadius: theme.radius.lg,
        padding: 16,
        opacity: disabled ? 0.5 : 1,
        transition: 'border-color .15s ease',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 8,
        }}
      >
        <span style={{ color: COLORS.primary, fontWeight: 700, fontSize: theme.font.lg }}>
          {question.time}
        </span>
        <span style={{ color: status.color, fontSize: theme.font.sm, fontWeight: 600 }}>
          {status.label}
        </span>
      </div>

      <div
        style={{
          color: COLORS.text,
          fontSize: theme.font.md,
          lineHeight: 1.5,
          marginBottom: answered ? 12 : 14,
        }}
      >
        {question.text}
      </div>

      {answered && entry && (
        <div style={{ marginBottom: 12 }}>
          {entry.answerText.trim() && (
            <div
              style={{
                fontSize: theme.font.sm,
                color: COLORS.text,
                lineHeight: 1.5,
                marginBottom: 8,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {entry.answerText}
            </div>
          )}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8,
              fontSize: theme.font.sm,
              color: COLORS.subText,
            }}
          >
            {entry.emotion && <span>💭 {entry.emotion}</span>}
            {typeof entry.energyScore === 'number' && <span>⚡ 에너지 {entry.energyScore}</span>}
            {entry.direction && <span>🧭 {DIRECTION_SHORT[entry.direction]}</span>}
          </div>
          {entry.actionText && (
            <div
              style={{
                marginTop: 8,
                fontSize: theme.font.sm,
                color: COLORS.text,
                background: COLORS.cardAlt,
                borderRadius: theme.radius.sm,
                padding: '8px 10px',
              }}
            >
              <span style={{ color: COLORS.subText }}>다음 행동 · </span>
              {entry.actionText}
            </div>
          )}
        </div>
      )}

      <div
        style={{
          fontSize: theme.font.sm,
          fontWeight: 600,
          color: answered ? COLORS.subText : COLORS.primary,
        }}
      >
        {disabled ? '설정에서 활성화' : answered ? '수정하기 →' : '답변하기 →'}
      </div>
    </button>
  );
}
