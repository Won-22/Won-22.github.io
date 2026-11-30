import { useState } from 'react';
import { countWithSpaces } from '../../../shared/charCount';
import { SUGGESTED_NARRATIVE_TITLES, type NarrativeInput } from '../../../shared/types';

interface Props {
  initial?: NarrativeInput;
  onSubmit(input: NarrativeInput): Promise<void>;
  onCancel(): void;
}

export default function NarrativeForm({ initial, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState<NarrativeInput>(initial ?? { title: '', body: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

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

  return (
    <div className="card stack">
      <label>
        제목
        <input list="narrative-titles" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="성장 과정, 가치관, 직업관 또는 직접 입력" />
        <datalist id="narrative-titles">
          {SUGGESTED_NARRATIVE_TITLES.map((t) => <option key={t} value={t} />)}
        </datalist>
      </label>
      <label>
        내용 <span className="muted">({countWithSpaces(form.body)}자)</span>
        <textarea rows={12} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="편하게 길게 써 주세요." />
      </label>
      {error && <p className="error-text">{error}</p>}
      <div className="row">
        <button className="primary" onClick={submit} disabled={saving}>{saving ? '저장 중…' : '저장'}</button>
        <button onClick={onCancel}>취소</button>
      </div>
    </div>
  );
}
