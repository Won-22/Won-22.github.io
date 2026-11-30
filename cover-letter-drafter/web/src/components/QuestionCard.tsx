import { useState } from 'react';
import { countWithSpaces, countWithoutSpaces } from '../../../shared/charCount';
import { findAiTone } from '../../../shared/aiTone';
import type { Experience, Question } from '../../../shared/types';

interface Props {
  question: Question;
  experiences: Experience[];
  canDraft: boolean;
  drafting: boolean;
  error: string;
  onChange(q: Question): void;
  onDraft(feedback?: string): Promise<boolean>;
  onDelete(): void;
}

export default function QuestionCard({ question: q, experiences, canDraft, drafting, error, onChange, onDraft, onDelete }: Props) {
  const [feedback, setFeedback] = useState('');
  const [copied, setCopied] = useState(false);
  const selected = q.selectedVersion !== null ? q.versions[q.selectedVersion] : null;
  const valid = q.prompt.trim().length > 0 && q.charLimit > 0;
  const pinnedCount = experiences.filter((e) => q.pinnedExperienceIds.includes(e.id)).length;

  const togglePin = (id: string) =>
    onChange({
      ...q,
      pinnedExperienceIds: q.pinnedExperienceIds.includes(id)
        ? q.pinnedExperienceIds.filter((x) => x !== id)
        : [...q.pinnedExperienceIds, id],
    });

  const editText = (text: string) => {
    if (q.selectedVersion === null) return;
    const versions = q.versions.map((v, i) =>
      i === q.selectedVersion ? { ...v, text, charCount: countWithSpaces(text), overLimit: countWithSpaces(text) > q.charLimit } : v,
    );
    onChange({ ...q, versions });
  };

  const copy = async () => {
    if (!selected) return;
    await navigator.clipboard.writeText(selected.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const withSpaces = selected ? countWithSpaces(selected.text) : 0;
  const aiTone = selected ? findAiTone(selected.text) : [];
  const usedTitles = selected
    ? selected.usedExperienceIds.map((id) => experiences.find((e) => e.id === id)?.title).filter(Boolean)
    : [];

  return (
    <div className="card stack">
      <div className="row">
        <label style={{ flex: 1 }}>문항<textarea rows={2} disabled={drafting} value={q.prompt} onChange={(e) => onChange({ ...q, prompt: e.target.value })} placeholder="예: 지원 동기와 입사 후 포부를 작성해 주세요." /></label>
        <label style={{ width: 120 }}>글자 수 (공백 포함)<input type="number" min={1} disabled={drafting} value={q.charLimit || ''} onChange={(e) => onChange({ ...q, charLimit: Number(e.target.value) || 0 })} /></label>
      </div>

      <details>
        <summary className="muted">
          쓸 경험 직접 고르기 {pinnedCount ? `(${pinnedCount}개 선택)` : '(비우면 Claude가 선택)'}
        </summary>
        <div className="row" style={{ marginTop: 8 }}>
          {experiences.map((e) => (
            <button key={e.id} disabled={drafting} className={`tag ${q.pinnedExperienceIds.includes(e.id) ? 'on' : ''}`} onClick={() => togglePin(e.id)}>{e.title}</button>
          ))}
        </div>
      </details>

      <div className="row">
        <button className="primary" disabled={!valid || !canDraft || drafting} onClick={() => onDraft()}>
          {drafting ? '작성 중…' : selected ? '새로 생성' : '초안 생성'}
        </button>
        <button className="danger" onClick={onDelete} disabled={drafting}>문항 삭제</button>
        {!canDraft && <span className="muted">내 이야기를 먼저 입력하세요.</span>}
      </div>
      {error && <p className="error-text">{error}</p>}

      {selected && (
        <div className="stack">
          <div className="row spread">
            <div className="row">
              {q.versions.map((v, i) => (
                <button key={v.createdAt + i} disabled={drafting} className={`tag ${i === q.selectedVersion ? 'on' : ''}`} onClick={() => onChange({ ...q, selectedVersion: i })} title={v.feedback ?? '첫 생성'}>
                  v{i + 1}
                </button>
              ))}
            </div>
            <button onClick={copy}>{copied ? '복사됨' : '복사'}</button>
          </div>
          <textarea className="draft-text" disabled={drafting} value={selected.text} onChange={(e) => editText(e.target.value)} />
          <div className="row spread">
            <span className={withSpaces > q.charLimit ? 'warn' : 'muted'}>
              공백 포함 {withSpaces} / {q.charLimit}자 · 공백 제외 {countWithoutSpaces(selected.text)}자
              {withSpaces > q.charLimit && ' · 글자 수 초과'}
            </span>
            {usedTitles.length > 0 && <span className="muted">사용한 경험: {usedTitles.join(', ')}</span>}
          </div>
          {aiTone.length > 0 && (
            <p className="warn" title={aiTone.map((h) => `${h.label}: ${h.hint}`).join('\n')}>
              AI 티 표현 {aiTone.length}개: {aiTone.map((h) => (h.count > 1 ? `${h.label} ×${h.count}` : h.label)).join(' · ')}
            </p>
          )}
          {selected.feedback && <p className="muted">이 버전의 피드백: {selected.feedback}</p>}
          <div className="row">
            <input style={{ flex: 1 }} disabled={drafting} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="피드백 (예: 첫 문장을 더 강하게, 수치를 강조)" />
            <button disabled={!feedback.trim() || !valid || !canDraft || drafting} onClick={async () => { if (await onDraft(feedback)) setFeedback(''); }}>다시 쓰기</button>
          </div>
        </div>
      )}
    </div>
  );
}
