import type { CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { QuestionCard } from '../components/QuestionCard';
import { EmptyState } from '../components/EmptyState';
import { AppButton } from '../components/AppButton';
import { COLORS, theme } from '../styles/theme';
import { todaySummary } from '../services/statsService';
import type { TodaySummary } from '../types';
import { DIRECTION_SHORT, NON_BLAME_MESSAGE } from '../utils/constants';
import { formatDateKo, todayStr } from '../utils/date';

export function HomeScreen() {
  const navigate = useNavigate();
  const questions = useAppStore((s) => s.questions);
  const todayEntries = useAppStore((s) => s.todayEntries);
  const notifPermission = useAppStore((s) => s.notifPermission);
  const requestNotifPermission = useAppStore((s) => s.requestNotifPermission);

  const enabled = questions.filter((q) => q.enabled);
  const entryByQuestion = new Map(todayEntries.map((e) => [e.questionId, e]));
  const summary = todaySummary(todayEntries, enabled);

  const showPermissionBanner =
    notifPermission === 'default' && enabled.length > 0;

  return (
    <div style={{ padding: '0 16px 24px' }}>
      <header style={{ padding: '20px 0 12px' }}>
        <div style={{ color: COLORS.subText, fontSize: theme.font.sm }}>
          {formatDateKo(todayStr())}
        </div>
        <h1 style={{ margin: '4px 0 0', fontSize: theme.font.xxl, fontWeight: 800 }}>
          오늘의 질문
        </h1>
      </header>

      {showPermissionBanner && (
        <div style={bannerStyle}>
          <div style={{ fontSize: theme.font.sm, lineHeight: 1.6, marginBottom: 10 }}>
            알림을 켜면 질문 시간마다 기록하라는 알림을 받을 수 있어요.
          </div>
          <AppButton
            onClick={() => void requestNotifPermission()}
            style={{ padding: '8px 14px', fontSize: theme.font.sm }}
          >
            알림 켜기
          </AppButton>
        </div>
      )}

      <SummaryCard summary={summary} />

      {enabled.length === 0 ? (
        <EmptyState
          icon="🌙"
          title="표시할 질문이 없어요"
          description="설정에서 질문을 추가하거나 기본 질문을 복원할 수 있어요."
          action={<AppButton onClick={() => navigate('/settings')}>설정으로 이동</AppButton>}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
          {enabled.map((q) => (
            <QuestionCard
              key={q.id}
              question={q}
              entry={entryByQuestion.get(q.id)}
              onClick={() => navigate(`/entry/${q.id}`)}
            />
          ))}
        </div>
      )}

      <p style={noteStyle}>{NON_BLAME_MESSAGE}</p>
    </div>
  );
}

function SummaryCard({ summary }: { summary: TodaySummary }) {
  const { answered, total, averageEnergy, topEmotion, direction } = summary;
  return (
    <div
      style={{
        background: COLORS.card,
        border: `1px solid ${COLORS.border}`,
        borderRadius: theme.radius.lg,
        padding: 16,
        marginTop: 4,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          marginBottom: 12,
        }}
      >
        <span style={{ color: COLORS.subText, fontSize: theme.font.sm }}>오늘 답변 완료</span>
        <span style={{ fontSize: theme.font.lg, fontWeight: 800 }}>
          <span style={{ color: COLORS.primary }}>{answered}</span>
          <span style={{ color: COLORS.subText }}> / {total}</span>
        </span>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <MiniStat label="평균 에너지" value={averageEnergy !== null ? `${averageEnergy}` : '—'} />
        <MiniStat label="많은 감정" value={topEmotion ?? '—'} />
      </div>

      <div style={{ marginTop: 12, fontSize: theme.font.sm, color: COLORS.subText }}>
        오늘의 방향성{' '}
        <span style={{ color: COLORS.danger }}>{DIRECTION_SHORT.HATED_LIFE} {direction.HATED_LIFE}</span>
        {' · '}
        <span style={{ color: COLORS.success }}>{DIRECTION_SHORT.WANTED_LIFE} {direction.WANTED_LIFE}</span>
        {' · '}
        <span>{DIRECTION_SHORT.UNKNOWN} {direction.UNKNOWN}</span>
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        flex: 1,
        background: COLORS.cardAlt,
        borderRadius: theme.radius.md,
        padding: '10px 12px',
      }}
    >
      <div style={{ fontSize: theme.font.xs, color: COLORS.subText }}>{label}</div>
      <div style={{ fontSize: theme.font.lg, fontWeight: 700, marginTop: 2 }}>{value}</div>
    </div>
  );
}

const bannerStyle: CSSProperties = {
  background: COLORS.cardAlt,
  border: `1px solid ${COLORS.border}`,
  borderRadius: theme.radius.md,
  padding: 14,
  marginBottom: 12,
};

const noteStyle: CSSProperties = {
  marginTop: 28,
  padding: '0 4px',
  color: COLORS.subText,
  fontSize: theme.font.xs,
  lineHeight: 1.7,
  textAlign: 'center',
};
