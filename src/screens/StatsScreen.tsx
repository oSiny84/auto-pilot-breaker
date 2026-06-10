import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { subDays } from 'date-fns';
import { useAppStore } from '../store/useAppStore';
import { getAllEntries } from '../db/entryRepository';
import type { Entry, EnergyTrendPoint } from '../types';
import { PageHeader } from '../components/PageHeader';
import { EmptyState } from '../components/EmptyState';
import { Loading } from '../components/Loading';
import { StatCard, StatBar } from '../components/StatCard';
import { COLORS, theme } from '../styles/theme';
import {
  aliveEntries,
  avoidanceFrequency,
  completionRate,
  completionStats,
  deadEntries,
  directionRatio,
  emotionFrequency,
  energyTrend,
  perQuestionEnergy,
  topTags,
} from '../services/statsService';
import { eachDateStr, formatDateShortKo, inRange, rangeForKey, toDateStr, todayStr } from '../utils/date';

export function StatsScreen() {
  const questions = useAppStore((s) => s.questions);
  const todayEntries = useAppStore((s) => s.todayEntries);
  const [entries, setEntries] = useState<Entry[] | null>(null);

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

  const enabledCount = questions.filter((q) => q.enabled).length;

  const stats = useMemo(() => {
    const all = entries ?? [];
    const r7 = rangeForKey('last7');
    const r30 = rangeForKey('last30');
    const dates7 = eachDateStr(r7.start, r7.end);
    const dates30 = eachDateStr(r30.start, r30.end);
    const e7 = all.filter((e) => inRange(e.date, r7));
    const e30 = all.filter((e) => inRange(e.date, r30));
    const trendStart = toDateStr(subDays(new Date(), 13));
    const trendDates = eachDateStr(trendStart, todayStr());

    return {
      rate7: completionRate(completionStats(e7, enabledCount, dates7)),
      rate30: completionRate(completionStats(e30, enabledCount, dates30)),
      trend: energyTrend(all, trendDates),
      emotions: emotionFrequency(all).slice(0, 8),
      avoidance: avoidanceFrequency(all).slice(0, 8),
      perQuestion: perQuestionEnergy(all, questions),
      direction: directionRatio(all),
      tags: topTags(all, 12),
      alive: aliveEntries(all).slice(0, 8),
      dead: deadEntries(all).slice(0, 8),
    };
  }, [entries, enabledCount, questions]);

  if (entries === null) {
    return (
      <div>
        <PageHeader title="통계" />
        <Loading />
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div>
        <PageHeader title="통계" />
        <EmptyState
          icon="📊"
          title="아직 분석할 기록이 없어요"
          description="며칠간 기록을 쌓으면 감정·에너지·방향성 패턴을 볼 수 있어요."
        />
      </div>
    );
  }

  const emotionMax = stats.emotions[0]?.count ?? 1;
  const avoidanceMax = stats.avoidance[0]?.count ?? 1;
  const dirMax = Math.max(stats.direction.total, 1);

  return (
    <div style={{ paddingBottom: 24 }}>
      <PageHeader title="통계" subtitle={`총 ${entries.length}개 기록`} />

      <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', gap: 12 }}>
          <div style={{ flex: 1 }}>
            <StatCard title="최근 7일 완료율" value={`${Math.round(stats.rate7 * 100)}%`} />
          </div>
          <div style={{ flex: 1 }}>
            <StatCard title="최근 30일 완료율" value={`${Math.round(stats.rate30 * 100)}%`} />
          </div>
        </div>

        <StatCard title="평균 에너지 추이 (최근 14일)">
          <EnergyTrend points={stats.trend} />
        </StatCard>

        <Section title="감정별 빈도">
          {stats.emotions.length ? (
            stats.emotions.map((f) => (
              <StatBar key={f.key} label={f.label} count={f.count} max={emotionMax} />
            ))
          ) : (
            <Empty />
          )}
        </Section>

        <Section title="질문별 평균 에너지">
          {stats.perQuestion.map((q) => (
            <div key={q.questionId} style={rowStyle}>
              <span style={{ color: COLORS.text, fontSize: theme.font.sm }}>
                {q.time} · {q.questionText.slice(0, 16)}
              </span>
              <span style={{ color: COLORS.primary, fontWeight: 700 }}>
                {q.average ?? '—'}
                {q.average !== null && (
                  <span style={{ color: COLORS.subText, fontWeight: 400 }}> ({q.count})</span>
                )}
              </span>
            </div>
          ))}
        </Section>

        <Section title="회피 유형 빈도">
          {stats.avoidance.length ? (
            stats.avoidance.map((f) => (
              <StatBar key={f.key} label={f.label} count={f.count} max={avoidanceMax} color={COLORS.warning} />
            ))
          ) : (
            <Empty />
          )}
        </Section>

        <Section title="방향성 비율">
          <StatBar label="원하는 삶으로 가는 중" count={stats.direction.WANTED_LIFE} max={dirMax} color={COLORS.success} />
          <StatBar label="싫어하는 삶으로 가는 중" count={stats.direction.HATED_LIFE} max={dirMax} color={COLORS.danger} />
          <StatBar label="잘 모르겠음" count={stats.direction.UNKNOWN} max={dirMax} color={COLORS.subText} />
        </Section>

        <Section title="자주 쓴 태그">
          {stats.tags.length ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {stats.tags.map((t) => (
                <span key={t.key} style={tagPillStyle}>
                  #{t.label} <span style={{ color: COLORS.subText }}>{t.count}</span>
                </span>
              ))}
            </div>
          ) : (
            <Empty />
          )}
        </Section>

        <Section title="‘살아있음’이 담긴 답변">
          <EntryMiniList entries={stats.alive} accent={COLORS.success} />
        </Section>

        <Section title="‘죽어있음’이 담긴 답변">
          <EntryMiniList entries={stats.dead} accent={COLORS.subText} />
        </Section>
      </div>
    </div>
  );
}

function EnergyTrend({ points }: { points: EnergyTrendPoint[] }) {
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 84 }}>
        {points.map((p) => {
          const height = p.average !== null ? Math.max(6, (p.average / 5) * 78) : 3;
          return (
            <div
              key={p.date}
              title={`${p.date}: ${p.average ?? '기록 없음'}`}
              style={{
                flex: 1,
                height,
                background: p.average !== null ? COLORS.primary : COLORS.cardAlt,
                borderRadius: 3,
              }}
            />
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
        <span>{points.length ? formatDateShortKo(points[0].date) : ''}</span>
        <span>{points.length ? formatDateShortKo(points[points.length - 1].date) : ''}</span>
      </div>
    </div>
  );
}

function EntryMiniList({ entries, accent }: { entries: Entry[]; accent: string }) {
  if (entries.length === 0) return <Empty />;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {entries.map((e) => (
        <div key={e.id} style={{ borderLeft: `2px solid ${accent}`, paddingLeft: 10 }}>
          <div style={{ fontSize: theme.font.xs, color: COLORS.subText }}>
            {e.date} · {e.scheduledTime}
          </div>
          <div
            style={{
              fontSize: theme.font.sm,
              color: COLORS.text,
              lineHeight: 1.5,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {e.answerText}
          </div>
        </div>
      ))}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div
      style={{
        background: COLORS.card,
        border: `1px solid ${COLORS.border}`,
        borderRadius: theme.radius.lg,
        padding: 16,
      }}
    >
      <h2 style={{ margin: '0 0 12px', fontSize: theme.font.md, fontWeight: 700 }}>{title}</h2>
      {children}
    </div>
  );
}

function Empty() {
  return <div style={{ color: COLORS.subText, fontSize: theme.font.sm }}>아직 데이터가 없어요.</div>;
}

const rowStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '7px 0',
  borderBottom: `1px solid ${COLORS.border}`,
};

const tagPillStyle: CSSProperties = {
  padding: '6px 10px',
  borderRadius: theme.radius.pill,
  background: COLORS.cardAlt,
  fontSize: theme.font.sm,
  color: COLORS.primary,
};
