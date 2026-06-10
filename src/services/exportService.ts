import type { Entry, Question } from '../types';
import { AI_COACHING_PROMPT, APP_NAME, DIRECTION_LABEL } from '../utils/constants';
import {
  averageEnergy,
  avoidanceFrequency,
  directionRatio,
  emotionFrequency,
} from './statsService';

// ---- helpers ----

function questionMap(questions: Question[]): Map<string, Question> {
  return new Map(questions.map((q) => [q.id, q]));
}

function questionTextFor(entry: Entry, qmap: Map<string, Question>): string {
  return qmap.get(entry.questionId)?.text ?? '(삭제된 질문)';
}

function sortByDateTime(entries: Entry[]): Entry[] {
  return [...entries].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.scheduledTime.localeCompare(b.scheduledTime);
  });
}

function periodOf(entries: Entry[]): { start: string; end: string } | null {
  if (entries.length === 0) return null;
  const dates = entries.map((e) => e.date).sort();
  return { start: dates[0], end: dates[dates.length - 1] };
}

// ---- Markdown (spec 3.6) ----

export function exportEntriesToMarkdown(entries: Entry[], questions: Question[]): string {
  const qmap = questionMap(questions);
  const sorted = sortByDateTime(entries);
  const period = periodOf(sorted);

  const lines: string[] = [];
  lines.push(`# ${APP_NAME} 기록`);
  if (period) {
    lines.push(`기간: ${period.start} ~ ${period.end}`);
  } else {
    lines.push('기간: (기록 없음)');
  }
  lines.push('');

  // Summary
  const energy = averageEnergy(sorted);
  const topEmotion = emotionFrequency(sorted)[0]?.label ?? '-';
  const topAvoidance = avoidanceFrequency(sorted)[0]?.label ?? '-';
  const dir = directionRatio(sorted);
  lines.push('## 요약');
  lines.push(`- 총 답변 수: ${sorted.length}`);
  lines.push(`- 평균 에너지: ${energy ?? '-'} / 5`);
  lines.push(`- 가장 많은 감정: ${topEmotion}`);
  lines.push(`- 가장 많은 회피 유형: ${topAvoidance}`);
  lines.push(`- 원하는 삶 방향: ${dir.WANTED_LIFE}회`);
  lines.push(`- 싫어하는 삶 방향: ${dir.HATED_LIFE}회`);
  lines.push(`- 잘 모르겠음: ${dir.UNKNOWN}회`);
  lines.push('');

  // By date
  lines.push('## 날짜별 기록');
  let currentDate = '';
  for (const e of sorted) {
    if (e.date !== currentDate) {
      currentDate = e.date;
      lines.push('');
      lines.push(`### ${currentDate}`);
    }
    lines.push('');
    lines.push(`#### ${e.scheduledTime}`);
    lines.push(`질문: ${questionTextFor(e, qmap)}`);
    lines.push('답변:');
    lines.push(e.answerText || '(빈 답변)');
    if (e.emotion) lines.push(`감정: ${e.emotion}  `);
    if (typeof e.energyScore === 'number') lines.push(`에너지: ${e.energyScore} / 5  `);
    if (e.direction) lines.push(`방향성: ${DIRECTION_LABEL[e.direction]}  `);
    if (e.avoidanceType) lines.push(`회피 유형: ${e.avoidanceType}  `);
    if (e.actionText) lines.push(`다음 행동: ${e.actionText}  `);
    if (e.tags && e.tags.length) lines.push(`태그: ${e.tags.join(', ')}`);
  }

  return lines.join('\n') + '\n';
}

// ---- JSON ----

export function exportEntriesToJson(entries: Entry[], questions: Question[]): string {
  const sorted = sortByDateTime(entries);
  const payload = {
    app: APP_NAME,
    exportedAt: new Date().toISOString(),
    period: periodOf(sorted),
    count: sorted.length,
    questions,
    entries: sorted,
  };
  return JSON.stringify(payload, null, 2);
}

// ---- CSV (UTF-8 BOM for Excel, spec 13) ----

function csvCell(value: string | number | undefined | null): string {
  const s = value === undefined || value === null ? '' : String(value);
  if (/[",\n\r]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

export function exportEntriesToCsv(entries: Entry[], questions: Question[]): string {
  const qmap = questionMap(questions);
  const sorted = sortByDateTime(entries);
  const header = [
    '날짜',
    '시간',
    '질문',
    '답변',
    '감정',
    '에너지',
    '방향성',
    '회피유형',
    '다음행동',
    '태그',
    '작성시각',
  ];
  const rows = sorted.map((e) =>
    [
      e.date,
      e.scheduledTime,
      questionTextFor(e, qmap),
      e.answerText,
      e.emotion ?? '',
      typeof e.energyScore === 'number' ? e.energyScore : '',
      e.direction ? DIRECTION_LABEL[e.direction] : '',
      e.avoidanceType ?? '',
      e.actionText ?? '',
      (e.tags ?? []).join('; '),
      e.answeredAt,
    ]
      .map(csvCell)
      .join(','),
  );
  const body = [header.map(csvCell).join(','), ...rows].join('\r\n');
  // UTF-8 BOM (﻿) so Excel detects the encoding correctly.
  return '﻿' + body + '\r\n';
}

// ---- AI coaching prompt (spec 4) ----

export function generateAiCoachingPrompt(entries: Entry[], questions: Question[]): string {
  return AI_COACHING_PROMPT + '\n---\n\n' + exportEntriesToMarkdown(entries, questions);
}

// ---- Save / share (web) ----

/**
 * Save and share a generated file. Uses the Web Share API (with files) when
 * available — ideal on Android — and falls back to a download. This replaces
 * the native expo-sharing/expo-file-system flow for the PWA.
 */
export async function saveAndShareFile(
  content: string,
  filename: string,
  mimeType: string,
): Promise<void> {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });

  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };
  if (typeof nav.share === 'function' && typeof File !== 'undefined') {
    const file = new File([blob], filename, { type: mimeType });
    if (nav.canShare?.({ files: [file] })) {
      try {
        await nav.share({ files: [file], title: filename });
        return;
      } catch (err) {
        // User cancelled the share sheet — treat as done, don't also download.
        if (err instanceof Error && err.name === 'AbortError') return;
        // Otherwise fall through to download.
      }
    }
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/** Convenience: copy text to clipboard (used by "AI 프롬프트 복사"). */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through
  }
  return false;
}
