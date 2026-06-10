import type { CSSProperties, ReactNode } from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { showTestNotification } from '../services/notificationService';
import type { Question } from '../types';
import { PageHeader } from '../components/PageHeader';
import { AppButton } from '../components/AppButton';
import { COLORS, theme } from '../styles/theme';
import { APP_POSITION, NON_BLAME_MESSAGE } from '../utils/constants';

export function SettingsScreen() {
  const navigate = useNavigate();
  const questions = useAppStore((s) => s.questions);
  const notifSupported = useAppStore((s) => s.notifSupported);
  const notifPermission = useAppStore((s) => s.notifPermission);
  const notifEnabled = useAppStore((s) => s.notifEnabled);
  const requestNotifPermission = useAppStore((s) => s.requestNotifPermission);
  const setNotifEnabled = useAppStore((s) => s.setNotifEnabled);
  const addQuestion = useAppStore((s) => s.addQuestion);
  const restoreDefaults = useAppStore((s) => s.restoreDefaults);
  const clearAllEntries = useAppStore((s) => s.clearAllEntries);

  const onRestore = async () => {
    if (!window.confirm('질문을 기본 6개로 되돌릴까요? 현재 질문 목록이 교체됩니다.')) return;
    await restoreDefaults();
    window.alert('기본 질문으로 복원했습니다.');
  };

  const onClearEntries = async () => {
    if (!window.confirm('모든 답변 기록을 삭제할까요? 이 작업은 되돌릴 수 없습니다.')) return;
    await clearAllEntries();
    window.alert('모든 기록을 삭제했습니다.');
  };

  return (
    <div style={{ paddingBottom: 24 }}>
      <PageHeader title="설정" />

      <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Section title="알림">
          {!notifSupported ? (
            <Note>이 브라우저는 알림을 지원하지 않습니다.</Note>
          ) : notifPermission === 'denied' ? (
            <Note>
              알림이 차단되어 있어요. 브라우저(또는 홈 화면 앱) 설정에서 이 사이트의 알림을 허용으로
              바꾼 뒤 다시 시도해주세요.
            </Note>
          ) : notifPermission !== 'granted' ? (
            <div>
              <Note>질문 시간마다 기록 알림을 받으려면 알림을 켜주세요.</Note>
              <div style={{ marginTop: 10 }}>
                <AppButton onClick={() => void requestNotifPermission()}>알림 켜기</AppButton>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Row label="알림 전체 켜기">
                <Switch checked={notifEnabled} onChange={(v) => void setNotifEnabled(v)} />
              </Row>
              <AppButton variant="secondary" onClick={() => void showTestNotification()}>
                테스트 알림 보내기
              </AppButton>
              <Note>
                웹 앱은 앱이 완전히 닫혀 있을 때 정확한 시각의 알림을 보장하지 못할 수 있어요(브라우저
                제약). 앱을 홈 화면에 설치하고 가끔 열어두면 가장 안정적입니다.
              </Note>
            </div>
          )}
        </Section>

        <Section
          title="질문 관리"
          right={
            <AppButton
              variant="secondary"
              onClick={() => void addQuestion({ time: '12:00', text: '새 질문', enabled: true })}
              style={{ padding: '8px 12px', fontSize: theme.font.sm }}
            >
              + 질문 추가
            </AppButton>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {questions.map((q) => (
              <QuestionRow key={q.id} question={q} />
            ))}
          </div>
          <div style={{ marginTop: 12 }}>
            <AppButton variant="secondary" fullWidth onClick={() => void onRestore()}>
              기본 질문 복원
            </AppButton>
          </div>
        </Section>

        <Section title="데이터">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <AppButton variant="secondary" fullWidth onClick={() => navigate('/export')}>
              데이터 내보내기 / AI 프롬프트
            </AppButton>
            <AppButton variant="danger" fullWidth onClick={() => void onClearEntries()}>
              모든 기록 삭제
            </AppButton>
          </div>
        </Section>

        <Section title="이 앱에 대해">
          <Note>{APP_POSITION}</Note>
          <div
            style={{
              marginTop: 10,
              padding: 12,
              borderRadius: theme.radius.md,
              background: COLORS.cardAlt,
              color: COLORS.text,
              fontSize: theme.font.sm,
              lineHeight: 1.6,
            }}
          >
            {NON_BLAME_MESSAGE}
          </div>
        </Section>
      </div>
    </div>
  );
}

function QuestionRow({ question }: { question: Question }) {
  const editQuestion = useAppStore((s) => s.editQuestion);
  const deleteQuestion = useAppStore((s) => s.deleteQuestion);
  const toggleQuestion = useAppStore((s) => s.toggleQuestion);
  const [time, setTime] = useState(question.time);
  const [text, setText] = useState(question.text);

  const commitTime = () => {
    if (time && time !== question.time) void editQuestion(question.id, { time });
  };
  const commitText = () => {
    const trimmed = text.trim();
    if (trimmed && trimmed !== question.text) void editQuestion(question.id, { text: trimmed });
    else if (!trimmed) setText(question.text);
  };
  const onDelete = () => {
    if (window.confirm('이 질문을 삭제할까요?')) void deleteQuestion(question.id);
  };

  return (
    <div
      style={{
        background: COLORS.cardAlt,
        border: `1px solid ${COLORS.border}`,
        borderRadius: theme.radius.md,
        padding: 12,
        opacity: question.enabled ? 1 : 0.55,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
        <input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          onBlur={commitTime}
          style={timeInputStyle}
        />
        <div style={{ flex: 1 }} />
        <Switch checked={question.enabled} onChange={(v) => void toggleQuestion(question.id, v)} />
        <button type="button" onClick={onDelete} style={deleteButtonStyle} aria-label="질문 삭제">
          🗑
        </button>
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commitText}
        rows={2}
        style={{
          width: '100%',
          background: COLORS.background,
          border: `1px solid ${COLORS.border}`,
          borderRadius: theme.radius.sm,
          padding: '8px 10px',
          fontSize: theme.font.sm,
          color: COLORS.text,
          outline: 'none',
        }}
      />
    </div>
  );
}

function Section({
  title,
  right,
  children,
}: {
  title: string;
  right?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      style={{
        background: COLORS.card,
        border: `1px solid ${COLORS.border}`,
        borderRadius: theme.radius.lg,
        padding: 16,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12,
        }}
      >
        <h2 style={{ margin: 0, fontSize: theme.font.md, fontWeight: 700 }}>{title}</h2>
        {right}
      </div>
      {children}
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <span style={{ fontSize: theme.font.md }}>{label}</span>
      {children}
    </div>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <p style={{ margin: 0, color: COLORS.subText, fontSize: theme.font.sm, lineHeight: 1.7 }}>
      {children}
    </p>
  );
}

function Switch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      style={{
        width: 46,
        height: 28,
        borderRadius: 999,
        border: 'none',
        background: checked ? COLORS.success : COLORS.border,
        position: 'relative',
        transition: 'background .15s ease',
        flexShrink: 0,
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: 3,
          left: checked ? 21 : 3,
          width: 22,
          height: 22,
          borderRadius: '50%',
          background: '#fff',
          transition: 'left .15s ease',
        }}
      />
    </button>
  );
}

const timeInputStyle: CSSProperties = {
  background: COLORS.background,
  border: `1px solid ${COLORS.border}`,
  borderRadius: theme.radius.sm,
  padding: '6px 8px',
  fontSize: theme.font.md,
  color: COLORS.text,
  colorScheme: 'dark',
  outline: 'none',
};

const deleteButtonStyle: CSSProperties = {
  background: 'transparent',
  border: 'none',
  fontSize: 18,
  padding: 4,
};
