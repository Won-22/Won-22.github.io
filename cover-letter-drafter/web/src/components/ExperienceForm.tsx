import { useState } from 'react';
import { SUGGESTED_TAGS, type ExperienceInput } from '../../../shared/types';

const EMPTY: ExperienceInput = {
  title: '', period: '', situation: '', task: '', action: '', result: '', learned: '', tags: [],
};

const FIELDS: [keyof Omit<ExperienceInput, 'title' | 'period' | 'tags'>, string, string][] = [
  ['situation', '상황 (S)', '어떤 상황이었나요?'],
  ['task', '과제 (T)', '맡은 역할이나 해결해야 할 문제는?'],
  ['action', '행동 (A)', '구체적으로 무엇을 했나요?'],
  ['result', '결과 (R)', '어떤 결과가 나왔나요? 수치가 있으면 좋아요.'],
  ['learned', '배운 점', '이 경험으로 무엇을 배우고 어떻게 성장했나요?'],
];

interface Props {
  initial?: ExperienceInput;
  onSubmit(input: ExperienceInput): Promise<void>;
  onCancel(): void;
}

export default function ExperienceForm({ initial, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState<ExperienceInput>(initial ?? EMPTY);
  const [tagInput, setTagInput] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof ExperienceInput>(key: K, value: ExperienceInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  const toggleTag = (tag: string) =>
    set('tags', form.tags.includes(tag) ? form.tags.filter((t) => t !== tag) : [...form.tags, tag]);
  const addCustomTag = () => {
    const t = tagInput.trim();
    if (t && !form.tags.includes(t)) set('tags', [...form.tags, t]);
    setTagInput('');
  };

  const submit = async () => {
    if (!form.title.trim()) return setError('제목을 입력하세요.');
    setSaving(true);
    setError('');
    try {
      await onSubmit(form);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const allTags = Array.from(new Set([...SUGGESTED_TAGS, ...form.tags]));

  return (
    <div className="card stack">
      <div className="row">
        <label style={{ flex: 2 }}>제목<input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="예: 학회 프로젝트 팀장" /></label>
        <label style={{ flex: 1 }}>기간<input value={form.period} onChange={(e) => set('period', e.target.value)} placeholder="2023.03 – 2023.08" /></label>
      </div>
      {FIELDS.map(([key, label, ph]) => (
        <label key={key}>{label}<textarea rows={3} value={form[key]} onChange={(e) => set(key, e.target.value)} placeholder={ph} /></label>
      ))}
      <div className="stack">
        <span className="muted">태그</span>
        <div className="row">
          {allTags.map((t) => (
            <button type="button" key={t} className={`tag ${form.tags.includes(t) ? 'on' : ''}`} onClick={() => toggleTag(t)}>{t}</button>
          ))}
        </div>
        <div className="row">
          <input value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomTag())} placeholder="직접 추가" />
          <button type="button" onClick={addCustomTag}>추가</button>
        </div>
      </div>
      {error && <p className="error-text">{error}</p>}
      <div className="row">
        <button className="primary" onClick={submit} disabled={saving}>{saving ? '저장 중…' : '저장'}</button>
        <button onClick={onCancel}>취소</button>
      </div>
    </div>
  );
}
