import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { getEntryByDateAndQuestion } from '../db/entryRepository';
import type { Direction, Entry } from '../types';
import { EmotionSelector } from '../components/EmotionSelector';
import { EnergySelector } from '../components/EnergySelector';
import { DirectionSelector } from '../components/DirectionSelector';
import { AvoidanceSelector } from '../components/AvoidanceSelector';
import { TagInput } from '../components/TagInput';
import { AppButton } from '../components/AppButton';
import { Loading } from '../components/Loading';
import { COLORS, theme } from '../styles/theme';
import { NON_BLAME_MESSAGE } from '../utils/constants';
import { currentTimeStr, formatDateKo, todayStr } from '../utils/date';

export function EntryScreen() {
  const { questionId = '' } = useParams();
  const [params] = useSearchParams();
  const date = params.get('date') || todayStr();
  const navigate = useNavigate();

  const questions = useAppStore((s) => s.questions);
  const saveEntry = useAppStore((s) => s.saveEntry);
  const removeEntry = useAppStore((s) => s.removeEntry);
  const question = useMemo(
    () => questions.find((q) => q.id === questionId),
    [questions, questionId],
  );

  const [existing, setExisting] = useState<Entry | undefined>();
  const [loaded, setLoaded] = useState(false);
  const [answerText, setAnswerText] = useState('');
  const [emotion, setEmotion] = useState<string | undefined>();
  const [energyScore, setEnergyScore] = useState<number | undefined>();
  const [direction, setDirection] = useState<Direction | undefined>();
  const [avoidanceType, setAvoidanceType] = useState<string | undefined>();
  const [tags, setTags] = useState<string[]>([]);
  const [actionText, setActionText] = useState('');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const found = await getEntryByDateAndQuestion(date, questionId);
      if (!active) return;
      if (found) {
        setExisting(found);
        setAnswerText(found.answerText);
        setEmotion(found.emotion);
        setEnergyScore(found.energyScore);
        setDirection(found.direction);
        setAvoidanceType(found.avoidanceType);
        setTags(found.tags ?? []);
        setActionText(found.actionText ?? '');
      }
      setLoaded(true);
    })();
    return () => {
      active = false;
    };
  }, [date, questionId]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const touch = () => setDirty(true);

  const goHome = () => navigate('/');

  const close = () => {
    if (dirty && !window.confirm('저장하지 않은 내용이 있습니다. 나가시겠어요?')) return;
    goHome();
  };

  const onSave = async () => {
    if (!question) return;
    // 모든 항목은 선택 사항. 단, 전부 비어 있으면 저장할 게 없으므로 막는다.
    const hasAnything =
      answerText.trim() !== '' ||
      !!emotion ||
      typeof energyScore === 'number' ||
      !!direction ||
      !!avoidanceType ||
      actionText.trim() !== '' ||
      tags.length > 0;
    if (!hasAnything) {
      window.alert('기록할 내용을 한 가지라도 입력하거나 선택해주세요.');
      return;
    }

    setSaving(true);
    try {
      await saveEntry(
        {
          questionId,
          date,
          scheduledTime: question.time,
          answerText: answerText.trim(),
          emotion,
          energyScore,
          direction,
          avoidanceType,
          tags,
          actionText: actionText.trim(),
        },
        existing?.id,
      );
      setDirty(false);
      goHome();
    } catch (e) {
      window.alert('저장 중 오류가 발생했습니다: ' + (e instanceof Error ? e.message : String(e)));
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async () => {
    if (!existing) return;
    if (!window.confirm('이 기록을 삭제할까요?')) return;
    try {
      await removeEntry(existing.id);
      setDirty(false);
      goHome();
    } catch (e) {
      window.alert('삭제 중 오류가 발생했습니다: ' + (e instanceof Error ? e.message : String(e)));
    }
  };

  if (!question) {
    return (
      <div style={{ padding: 24, textAlign: 'center' }}>
        <p style={{ color: COLORS.subText }}>질문을 찾을 수 없습니다.</p>
        <AppButton onClick={goHome}>홈으로</AppButton>
      </div>
    );
  }

  const timeLabel = existing
    ? `기록 시각 ${currentTimeStr(new Date(existing.answeredAt))}`
    : `지금 ${currentTimeStr()}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh' }}>
      <header style={headerStyle}>
        <button type="button" onClick={close} style={iconButtonStyle} aria-label="닫기">
          ✕
        </button>
        <span style={{ fontWeight: 700, fontSize: theme.font.md }}>
          {existing ? '기록 수정' : '기록하기'}
        </span>
        {existing ? (
          <button
            type="button"
            onClick={() => void onDelete()}
            style={{ ...iconButtonStyle, color: COLORS.danger }}
            aria-label="삭제"
          >
            🗑
          </button>
        ) : (
          <span style={{ width: 36 }} />
        )}
      </header>

      {!loaded ? (
        <Loading />
      ) : (
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px 24px' }}>
          <div style={questionCardStyle}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                color: COLORS.subText,
                fontSize: theme.font.sm,
                marginBottom: 8,
              }}
            >
              <span style={{ color: COLORS.primary, fontWeight: 700 }}>{question.time}</span>
              <span>
                {formatDateKo(date)} · {timeLabel}
              </span>
            </div>
            <div style={{ fontSize: theme.font.lg, lineHeight: 1.5, fontWeight: 600 }}>
              {question.text}
            </div>
          </div>

          <p
            style={{
              color: COLORS.subText,
              fontSize: theme.font.sm,
              lineHeight: 1.6,
              margin: '16px 0 0',
            }}
          >
            원하는 항목만 채워도 됩니다. 비워둔 항목은 저장되지 않아요.
          </p>

          <Field label="답변">
            <textarea
              autoFocus
              value={answerText}
              onChange={(e) => {
                setAnswerText(e.target.value);
                touch();
              }}
              placeholder="떠오르는 대로 짧게 적어도 괜찮아요."
              rows={4}
              style={inputStyle}
            />
          </Field>

          <Field label="감정">
            <EmotionSelector
              value={emotion}
              onChange={(v) => {
                setEmotion(v);
                touch();
              }}
            />
          </Field>

          <Field label="에너지 점수" hint="1(거의 없음) ~ 5(가득함)">
            <EnergySelector
              value={energyScore}
              onChange={(v) => {
                setEnergyScore(v);
                touch();
              }}
            />
          </Field>

          <Field label="방향성">
            <DirectionSelector
              value={direction}
              onChange={(v) => {
                setDirection(v);
                touch();
              }}
            />
          </Field>

          <Field label="회피 유형">
            <AvoidanceSelector
              value={avoidanceType}
              onChange={(v) => {
                setAvoidanceType(v);
                touch();
              }}
            />
          </Field>

          <Field label="태그">
            <TagInput
              value={tags}
              onChange={(v) => {
                setTags(v);
                touch();
              }}
            />
          </Field>

          <Field label="다음 행동 1개">
            <input
              value={actionText}
              onChange={(e) => {
                setActionText(e.target.value);
                touch();
              }}
              placeholder="아주 작은 한 걸음이면 충분해요."
              style={inputStyle}
            />
          </Field>

          <p
            style={{
              color: COLORS.subText,
              fontSize: theme.font.xs,
              lineHeight: 1.7,
              textAlign: 'center',
              marginTop: 12,
            }}
          >
            {NON_BLAME_MESSAGE}
          </p>
        </div>
      )}

      <div style={footerStyle}>
        <AppButton fullWidth disabled={saving} onClick={() => void onSave()}>
          {saving ? '저장 중…' : existing ? '수정 저장' : '저장하기'}
        </AppButton>
        {!existing && (
          <button type="button" onClick={close} style={skipButtonStyle}>
            오늘은 건너뛰기
          </button>
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div style={{ marginTop: 20 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 10 }}>
        <span style={{ fontSize: theme.font.md, fontWeight: 700 }}>{label}</span>
        {required && <span style={{ color: COLORS.primary, fontSize: theme.font.sm }}>*</span>}
        {hint && <span style={{ color: COLORS.subText, fontSize: theme.font.xs }}>{hint}</span>}
      </div>
      {children}
    </div>
  );
}

const headerStyle: CSSProperties = {
  flex: 'none',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '12px 12px',
  borderBottom: `1px solid ${COLORS.border}`,
  background: COLORS.background,
};

const iconButtonStyle: CSSProperties = {
  width: 36,
  height: 36,
  borderRadius: theme.radius.md,
  border: 'none',
  background: 'transparent',
  color: COLORS.text,
  fontSize: 18,
};

const questionCardStyle: CSSProperties = {
  background: COLORS.card,
  border: `1px solid ${COLORS.border}`,
  borderRadius: theme.radius.lg,
  padding: 16,
};

const inputStyle: CSSProperties = {
  width: '100%',
  background: COLORS.background,
  border: `1px solid ${COLORS.border}`,
  borderRadius: theme.radius.md,
  padding: '12px 12px',
  fontSize: theme.font.md,
  lineHeight: 1.5,
  outline: 'none',
};

const footerStyle: CSSProperties = {
  flex: 'none',
  padding: '12px 16px',
  paddingBottom: 'calc(12px + env(safe-area-inset-bottom))',
  borderTop: `1px solid ${COLORS.border}`,
  background: COLORS.background,
};

const skipButtonStyle: CSSProperties = {
  display: 'block',
  width: '100%',
  marginTop: 10,
  padding: '8px',
  background: 'transparent',
  border: 'none',
  color: COLORS.subText,
  fontSize: theme.font.sm,
  fontWeight: 600,
};
