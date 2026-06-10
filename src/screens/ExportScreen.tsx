import type { CSSProperties } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { subDays } from 'date-fns';
import { useAppStore } from '../store/useAppStore';
import { getEntriesInRange } from '../db/entryRepository';
import type { Entry, ExportFormat, ExportRangeKey } from '../types';
import { PageHeader } from '../components/PageHeader';
import { AppButton } from '../components/AppButton';
import { Chip } from '../components/Chip';
import { COLORS, theme } from '../styles/theme';
import {
  copyToClipboard,
  exportEntriesToCsv,
  exportEntriesToJson,
  exportEntriesToMarkdown,
  generateAiCoachingPrompt,
  saveAndShareFile,
} from '../services/exportService';
import { rangeForKey, toDateStr, todayStr } from '../utils/date';

const RANGES: { key: ExportRangeKey; label: string }[] = [
  { key: 'today', label: '오늘' },
  { key: 'last7', label: '최근 7일' },
  { key: 'last30', label: '최근 30일' },
  { key: 'all', label: '전체' },
  { key: 'custom', label: '직접 선택' },
];

const FORMATS: { key: ExportFormat; label: string }[] = [
  { key: 'markdown', label: 'Markdown' },
  { key: 'json', label: 'JSON' },
  { key: 'csv', label: 'CSV' },
];

const MIME: Record<ExportFormat, string> = {
  markdown: 'text/markdown',
  json: 'application/json',
  csv: 'text/csv',
};
const EXT: Record<ExportFormat, string> = { markdown: 'md', json: 'json', csv: 'csv' };

export function ExportScreen() {
  const questions = useAppStore((s) => s.questions);
  const todayEntries = useAppStore((s) => s.todayEntries);

  const [rangeKey, setRangeKey] = useState<ExportRangeKey>('last7');
  const [customStart, setCustomStart] = useState(toDateStr(subDays(new Date(), 6)));
  const [customEnd, setCustomEnd] = useState(todayStr());
  const [entries, setEntries] = useState<Entry[]>([]);
  const [format, setFormat] = useState<ExportFormat>('markdown');
  const [busy, setBusy] = useState(false);

  const range = useMemo(
    () => rangeForKey(rangeKey, { start: customStart, end: customEnd }),
    [rangeKey, customStart, customEnd],
  );

  useEffect(() => {
    let active = true;
    void (async () => {
      const result = await getEntriesInRange(range.start, range.end);
      if (active) setEntries(result);
    })();
    return () => {
      active = false;
    };
  }, [range.start, range.end, todayEntries]);

  const content = useMemo(() => {
    if (format === 'json') return exportEntriesToJson(entries, questions);
    if (format === 'csv') return exportEntriesToCsv(entries, questions);
    return exportEntriesToMarkdown(entries, questions);
  }, [format, entries, questions]);

  const fileTag = rangeKey === 'all' ? 'all' : `${range.start}_${range.end}`;

  const withBusy = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      window.alert('처리 중 오류가 발생했습니다: ' + (e instanceof Error ? e.message : String(e)));
    } finally {
      setBusy(false);
    }
  };

  const onExport = () =>
    withBusy(() =>
      saveAndShareFile(content, `auto-pilot-breaker_${fileTag}.${EXT[format]}`, MIME[format]),
    );

  const onAiPrompt = () =>
    withBusy(async () => {
      const prompt = generateAiCoachingPrompt(entries, questions);
      await saveAndShareFile(prompt, `ai-coaching_${fileTag}.md`, 'text/markdown');
    });

  const onCopyAi = () =>
    withBusy(async () => {
      const ok = await copyToClipboard(generateAiCoachingPrompt(entries, questions));
      window.alert(ok ? 'AI 상담용 프롬프트를 복사했어요. 붙여넣기 하세요.' : '복사에 실패했어요. 아래 미리보기에서 직접 복사해주세요.');
    });

  const onCopyContent = () =>
    withBusy(async () => {
      const ok = await copyToClipboard(content);
      window.alert(ok ? '복사했어요.' : '복사에 실패했어요.');
    });

  return (
    <div style={{ paddingBottom: 24 }}>
      <PageHeader title="내보내기" subtitle="기록을 파일로 저장하거나 AI에게 붙여넣기" />

      <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <Label>기간</Label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {RANGES.map((r) => (
              <Chip
                key={r.key}
                label={r.label}
                size="sm"
                selected={rangeKey === r.key}
                onClick={() => setRangeKey(r.key)}
              />
            ))}
          </div>
          {rangeKey === 'custom' && (
            <div style={{ display: 'flex', gap: 8, marginTop: 10, alignItems: 'center' }}>
              <input
                type="date"
                value={customStart}
                max={customEnd}
                onChange={(e) => setCustomStart(e.target.value)}
                style={dateInputStyle}
              />
              <span style={{ color: COLORS.subText }}>~</span>
              <input
                type="date"
                value={customEnd}
                min={customStart}
                max={todayStr()}
                onChange={(e) => setCustomEnd(e.target.value)}
                style={dateInputStyle}
              />
            </div>
          )}
        </div>

        <div>
          <Label>형식</Label>
          <div style={{ display: 'flex', gap: 8 }}>
            {FORMATS.map((f) => (
              <Chip
                key={f.key}
                label={f.label}
                selected={format === f.key}
                onClick={() => setFormat(f.key)}
              />
            ))}
          </div>
        </div>

        <div style={countBadgeStyle}>
          이 기간의 기록: <strong style={{ color: COLORS.primary }}>{entries.length}개</strong>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <AppButton fullWidth disabled={busy} onClick={onExport}>
            {format.toUpperCase()} 내보내기 / 공유
          </AppButton>
          <AppButton variant="secondary" fullWidth disabled={busy} onClick={onCopyContent}>
            현재 형식 복사
          </AppButton>
        </div>

        <div
          style={{
            borderTop: `1px solid ${COLORS.border}`,
            paddingTop: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <Label>AI 상담용</Label>
          <p style={{ margin: 0, color: COLORS.subText, fontSize: theme.font.sm, lineHeight: 1.7 }}>
            분석 요청 프롬프트와 기록을 합친 Markdown을 만들어요. 그대로 AI에게 붙여넣으면 됩니다.
          </p>
          <AppButton fullWidth disabled={busy} onClick={onAiPrompt}>
            AI 상담용 프롬프트 생성 / 공유
          </AppButton>
          <AppButton variant="secondary" fullWidth disabled={busy} onClick={onCopyAi}>
            AI 프롬프트 복사
          </AppButton>
        </div>

        <div>
          <Label>미리보기</Label>
          <textarea
            readOnly
            value={content.length > 4000 ? content.slice(0, 4000) + '\n…' : content}
            rows={12}
            style={previewStyle}
            onFocus={(e) => e.currentTarget.select()}
          />
        </div>
      </div>
    </div>
  );
}

function Label({ children }: { children: string }) {
  return (
    <div style={{ fontSize: theme.font.sm, fontWeight: 700, marginBottom: 10 }}>{children}</div>
  );
}

const dateInputStyle: CSSProperties = {
  flex: 1,
  background: COLORS.card,
  border: `1px solid ${COLORS.border}`,
  borderRadius: theme.radius.md,
  padding: '10px 12px',
  fontSize: theme.font.sm,
  color: COLORS.text,
  colorScheme: 'dark',
  outline: 'none',
};

const countBadgeStyle: CSSProperties = {
  background: COLORS.card,
  border: `1px solid ${COLORS.border}`,
  borderRadius: theme.radius.md,
  padding: '10px 14px',
  fontSize: theme.font.sm,
  color: COLORS.subText,
};

const previewStyle: CSSProperties = {
  width: '100%',
  background: COLORS.card,
  border: `1px solid ${COLORS.border}`,
  borderRadius: theme.radius.md,
  padding: 12,
  fontSize: theme.font.xs,
  lineHeight: 1.6,
  color: COLORS.subText,
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  outline: 'none',
};
