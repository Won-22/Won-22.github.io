import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError } from '../api';
import QuestionCard from '../components/QuestionCard';
import { confirmLeave, setUnsaved } from '../unsavedChanges';
import type { Application, Experience, Question } from '../../../shared/types';

const newQuestion = (): Question => ({
  id: crypto.randomUUID(), prompt: '', charLimit: 1000, pinnedExperienceIds: [], versions: [], selectedVersion: null,
});

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [app, setApp] = useState<Application | null>(null);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [hasStory, setHasStory] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [drafting, setDrafting] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!id) return;
    Promise.all([api.getApplication(id), api.listExperiences(), api.listNarratives()])
      .then(([a, e, n]) => {
        setApp(a);
        setExperiences(e);
        setHasStory(e.length > 0 || n.some((x) => x.body.trim()));
      })
      .catch((e) => setPageError(e.message));
  }, [id]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useEffect(() => {
    setUnsaved(dirty);
  }, [dirty]);
  useEffect(() => () => setUnsaved(false), []);

  if (pageError) return <p className="error-text">{pageError}</p>;
  if (!app) return <p className="muted">불러오는 중…</p>;

  const update = (next: Application) => { setApp(next); setDirty(true); };
  const updateQuestion = (q: Question) => update({ ...app, questions: app.questions.map((x) => (x.id === q.id ? q : x)) });

  const save = async (current: Application = app): Promise<Application | null> => {
    setSaving(true);
    setSaveError('');
    try {
      const saved = await api.updateApplication(current);
      setApp(saved);
      setDirty(false);
      return saved;
    } catch (e) {
      setSaveError((e as Error).message);
      return null;
    } finally {
      setSaving(false);
    }
  };

  const draft = async (qid: string, feedback?: string): Promise<boolean> => {
    setErrors((m) => ({ ...m, [qid]: '' }));
    if (dirty && !(await save())) return false;
    setDrafting((m) => ({ ...m, [qid]: true }));
    try {
      const { question } = await api.draft(app.id, qid, feedback);
      setApp((prev) => (prev ? { ...prev, questions: prev.questions.map((x) => (x.id === qid ? question : x)) } : prev));
      return true;
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : '초안 생성에 실패했습니다. 다시 시도하세요.';
      setErrors((m) => ({ ...m, [qid]: msg }));
      return false;
    } finally {
      setDrafting((m) => ({ ...m, [qid]: false }));
    }
  };

  const removeQuestion = (qid: string) => {
    if (!confirm('이 문항과 모든 버전을 삭제할까요?')) return;
    update({ ...app, questions: app.questions.filter((q) => q.id !== qid) });
  };

  return (
    <div className="stack">
      <div className="row spread">
        <Link to="/" className="muted" onClick={(e) => { if (!confirmLeave()) e.preventDefault(); }}>← 지원서 목록</Link>
        <div className="row">
          {saveError && <span className="error-text">{saveError}</span>}
          <button className="primary" disabled={!dirty || saving} onClick={() => save()}>
            {saving ? '저장 중…' : dirty ? '저장' : '저장됨'}
          </button>
        </div>
      </div>

      <div className="card stack">
        <div className="row">
          <label style={{ flex: 1 }}>회사명<input value={app.company} onChange={(e) => update({ ...app, company: e.target.value })} /></label>
          <label style={{ flex: 1 }}>직무<input value={app.role} onChange={(e) => update({ ...app, role: e.target.value })} /></label>
        </div>
        <label>공고·인재상<textarea rows={4} value={app.posting} onChange={(e) => update({ ...app, posting: e.target.value })} /></label>
      </div>

      {app.questions.map((q) => (
        <QuestionCard
          key={q.id}
          question={q}
          experiences={experiences}
          canDraft={hasStory}
          drafting={!!drafting[q.id]}
          error={errors[q.id] ?? ''}
          onChange={updateQuestion}
          onDraft={(fb) => draft(q.id, fb)}
          onDelete={() => removeQuestion(q.id)}
        />
      ))}

      <button onClick={() => update({ ...app, questions: [...app.questions, newQuestion()] })}>+ 문항 추가</button>
    </div>
  );
}
