import type { CSSProperties } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { getAllEntries } from '../db/entryRepository';
import type { Entry } from '../types';
import { PageHeader } from '../components/PageHeader';
import { EmptyState } from '../components/EmptyState';
import { Loading } from '../components/Loading';
import { Chip } from '../components/Chip';
import { COLORS, theme } from '../styles/theme';
import { DIRECTION_SHORT } from '../utils/constants';
import { formatDateKo } from '../utils/date';

export function HistoryScreen() {
  const navigate = useNavigate();
  const questions = useAppStore((s) => s.questions);
  const todayEntries = useAppStore((s) => s.todayEntries);

  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [search, setSearch] = useState('');
  const [emotionFilter, setEmotionFilter] = useState<string | undefined>();
  const [questionFilter, setQuestionFilter] = useState<string>('');

  useEffect(() => {
    let active = true;
    void (async () => {
      const all = await getAllEntries();
      if (active) setEntries(all);
    })();
    return () => {
      active = false;
    };
  }, [todayEntries]);

  const qmap = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  const emotionsInData = useMemo(
    () => Array.from(new Set((entries ?? []).map((e) => e.emotion).filter((v): v is string => !!v))),
    [entries],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (entries ?? []).filter((e) => {
      if (emotionFilter && e.emotion !== emotionFilter) return false;
      if (questionFilter && e.questionId !== questionFilter) return false;
      if (q) {
        const hay = [
          e.answerText,
          e.actionText ?? '',
          (e.tags ?? []).join(' '),
          qmap.get(e.questionId)?.text ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [entries, emotionFilter, questionFilter, search, qmap]);

  const groups = useMemo(() => {
    const map = new Map<string, Entry[]>();
    for (const e of filtered) {
      if (!map.has(e.date)) map.set(e.date, []);
      map.get(e.date)!.push(e);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
    }
    return Array.from(map.entries());
  }, [filtered]);

  if (entries === null) {
    return (
      <div>
        <PageHeader title="기록" />
        <Loading />
      </div>
    );
  }

  const hasAny = entries.length > 0;

  return (
    <div style={{ paddingBottom: 8 }}>
      <PageHeader title="기록" subtitle={`총 ${entries.length}개`} />

      {hasAny && (
        <div style={{ padding: '0 16px' }}>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 답변·태그·질문 검색"
            style={searchStyle}
          />

          <div style={filterRowStyle}>
            <select
              value={questionFilter}
              onChange={(e) => setQuestionFilter(e.target.value)}
              style={selectStyle}
            >
              <option value="">전체 질문</option>
              {questions.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.time} · {q.text.slice(0, 14)}
                </option>
              ))}
            </select>
          </div>

          {emotionsInData.length > 0 && (
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 8 }}>
              <Chip
                label="전체 감정"
                size="sm"
                selected={!emotionFilter}
                onClick={() => setEmotionFilter(undefined)}
              />
              {emotionsInData.map((em) => (
                <Chip
                  key={em}
                  label={em}
                  size="sm"
                  selected={emotionFilter === em}
                  onClick={() => setEmotionFilter(emotionFilter === em ? undefined : em)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {!hasAny ? (
        <EmptyState
          icon="📭"
          title="아직 기록이 없어요"
          description="홈에서 오늘의 질문에 답하면 여기에 쌓입니다."
        />
      ) : filtered.length === 0 ? (
        <EmptyState icon="🔍" title="조건에 맞는 기록이 없어요" />
      ) : (
        <div style={{ padding: '4px 16px 24px' }}>
          {groups.map(([date, list]) => (
            <section key={date} style={{ marginTop: 18 }}>
              <h2 style={dateHeadingStyle}>{formatDateKo(date)}</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {list.map((e) => (
                  <HistoryCard
                    key={e.id}
                    entry={e}
                    questionText={qmap.get(e.questionId)?.text ?? '(삭제된 질문)'}
                    onClick={() => navigate(`/entry/${e.questionId}?date=${e.date}`)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function HistoryCard({
  entry,
  questionText,
  onClick,
}: {
  entry: Entry;
  questionText: string;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} style={historyCardStyle}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: theme.font.sm,
          color: COLORS.subText,
          marginBottom: 6,
        }}
      >
        <span style={{ color: COLORS.primary, fontWeight: 700 }}>{entry.scheduledTime}</span>
        <span>{questionText.slice(0, 18)}</span>
      </div>
      <div
        style={{
          fontSize: theme.font.md,
          color: COLORS.text,
          lineHeight: 1.5,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}
      >
        {entry.answerText}
      </div>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          marginTop: 8,
          fontSize: theme.font.xs,
          color: COLORS.subText,
        }}
      >
        {entry.emotion && <span>💭 {entry.emotion}</span>}
        {typeof entry.energyScore === 'number' && <span>⚡ {entry.energyScore}</span>}
        {entry.direction && <span>🧭 {DIRECTION_SHORT[entry.direction]}</span>}
        {(entry.tags ?? []).map((t) => (
          <span key={t} style={{ color: COLORS.primary }}>
            #{t}
          </span>
        ))}
      </div>
    </button>
  );
}

const searchStyle: CSSProperties = {
  width: '100%',
  background: COLORS.card,
  border: `1px solid ${COLORS.border}`,
  borderRadius: theme.radius.md,
  padding: '11px 12px',
  fontSize: theme.font.md,
  outline: 'none',
  marginBottom: 10,
};

const filterRowStyle: CSSProperties = {
  display: 'flex',
  gap: 8,
  marginBottom: 10,
};

const selectStyle: CSSProperties = {
  flex: 1,
  background: COLORS.card,
  border: `1px solid ${COLORS.border}`,
  borderRadius: theme.radius.md,
  padding: '10px 12px',
  fontSize: theme.font.sm,
  outline: 'none',
};

const dateHeadingStyle: CSSProperties = {
  margin: '0 0 10px',
  fontSize: theme.font.md,
  fontWeight: 700,
  color: COLORS.subText,
};

const historyCardStyle: CSSProperties = {
  textAlign: 'left',
  width: '100%',
  display: 'block',
  background: COLORS.card,
  border: `1px solid ${COLORS.border}`,
  borderRadius: theme.radius.lg,
  padding: 14,
};
