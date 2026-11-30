import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import type { Application } from '../../../shared/types';

export default function ApplicationsPage() {
  const [apps, setApps] = useState<Application[]>([]);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ company: '', role: '', posting: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const load = () => api.listApplications().then(setApps).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const create = async () => {
    if (!form.company.trim() || !form.role.trim()) return setError('회사명과 직무를 입력하세요.');
    try {
      const created = await api.createApplication(form);
      navigate(`/applications/${created.id}`);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const remove = async (id: string) => {
    if (!confirm('이 지원서와 모든 초안을 삭제할까요? 되돌릴 수 없습니다.')) return;
    await api.deleteApplication(id);
    await load();
  };

  return (
    <div>
      <div className="row spread" style={{ marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>지원서</h2>
        <button className="primary" onClick={() => setCreating(true)}>새 지원서</button>
      </div>
      {error && <p className="error-text">{error}</p>}

      {creating && (
        <div className="card stack">
          <div className="row">
            <label style={{ flex: 1 }}>회사명<input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></label>
            <label style={{ flex: 1 }}>직무<input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} /></label>
          </div>
          <label>공고·인재상 (선택)<textarea rows={5} value={form.posting} onChange={(e) => setForm({ ...form, posting: e.target.value })} placeholder="채용공고나 인재상을 붙여넣으세요." /></label>
          <div className="row">
            <button className="primary" onClick={create}>만들기</button>
            <button onClick={() => setCreating(false)}>취소</button>
          </div>
        </div>
      )}

      {apps.map((a) => (
        <div className="card row spread" key={a.id}>
          <Link to={`/applications/${a.id}`} style={{ color: 'inherit', textDecoration: 'none', flex: 1 }}>
            <strong>{a.company}</strong> · {a.role}
            <div className="muted">문항 {a.questions.length}개 · 수정 {new Date(a.updatedAt).toLocaleString('ko-KR')}</div>
          </Link>
          <button className="danger" onClick={() => remove(a.id)}>삭제</button>
        </div>
      ))}
      {apps.length === 0 && !creating && <p className="muted">아직 지원서가 없어요. "새 지원서"로 시작하세요.</p>}
    </div>
  );
}
