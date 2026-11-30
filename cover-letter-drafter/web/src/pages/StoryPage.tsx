import { useEffect, useState } from 'react';
import { api } from '../api';
import ExperienceForm from '../components/ExperienceForm';
import NarrativeForm from '../components/NarrativeForm';
import type { Experience, Narrative } from '../../../shared/types';

type Editing = { kind: 'new' } | { kind: 'edit'; id: string } | null;

export default function StoryPage() {
  const [tab, setTab] = useState<'experiences' | 'narratives'>('experiences');
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [narratives, setNarratives] = useState<Narrative[]>([]);
  const [editing, setEditing] = useState<Editing>(null);
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = () =>
    Promise.all([api.listExperiences(), api.listNarratives()])
      .then(([e, n]) => { setExperiences(e); setNarratives(n); })
      .catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const switchTab = (t: typeof tab) => { setTab(t); setEditing(null); };
  const remove = async (fn: () => Promise<void>) => {
    if (!confirm('삭제할까요? 되돌릴 수 없습니다.')) return;
    await fn();
    await load();
  };

  const allTags = Array.from(new Set(experiences.flatMap((e) => e.tags)));
  const shown = tagFilter ? experiences.filter((e) => e.tags.includes(tagFilter)) : experiences;

  return (
    <div>
      <div className="tabs">
        <button className={tab === 'experiences' ? 'active' : ''} onClick={() => switchTab('experiences')}>경험 카드 ({experiences.length})</button>
        <button className={tab === 'narratives' ? 'active' : ''} onClick={() => switchTab('narratives')}>자유 서술 ({narratives.length})</button>
      </div>
      {error && <p className="error-text">{error}</p>}

      {tab === 'experiences' && (
        <>
          <div className="row spread" style={{ marginBottom: 12 }}>
            <div className="row">
              <button className={`tag ${tagFilter === null ? 'on' : ''}`} onClick={() => setTagFilter(null)}>전체</button>
              {allTags.map((t) => (
                <button key={t} className={`tag ${tagFilter === t ? 'on' : ''}`} onClick={() => setTagFilter(t)}>{t}</button>
              ))}
            </div>
            <button className="primary" onClick={() => setEditing({ kind: 'new' })}>경험 추가</button>
          </div>
          {editing?.kind === 'new' && (
            <ExperienceForm
              onCancel={() => setEditing(null)}
              onSubmit={async (input) => { await api.createExperience(input); setEditing(null); await load(); }}
            />
          )}
          {shown.map((e) =>
            editing?.kind === 'edit' && editing.id === e.id ? (
              <ExperienceForm
                key={e.id}
                initial={e}
                onCancel={() => setEditing(null)}
                onSubmit={async (input) => { await api.updateExperience(e.id, input); setEditing(null); await load(); }}
              />
            ) : (
              <div className="card" key={e.id}>
                <div className="row spread">
                  <strong>{e.title}</strong>
                  <div className="row">
                    <button onClick={() => setEditing({ kind: 'edit', id: e.id })}>수정</button>
                    <button className="danger" onClick={() => remove(() => api.deleteExperience(e.id))}>삭제</button>
                  </div>
                </div>
                {e.period && <p className="muted">{e.period}</p>}
                {e.action && <p>{e.action}</p>}
                <div className="row">{e.tags.map((t) => <span key={t} className="tag">{t}</span>)}</div>
              </div>
            ),
          )}
          {experiences.length === 0 && !editing && <p className="muted">아직 경험 카드가 없어요. 자소서에 쓸 만한 경험을 하나씩 추가해 보세요.</p>}
        </>
      )}

      {tab === 'narratives' && (
        <>
          <div className="row spread" style={{ marginBottom: 12 }}>
            <span className="muted">성장 과정·가치관처럼 길게 쓰는 이야기</span>
            <button className="primary" onClick={() => setEditing({ kind: 'new' })}>서술 추가</button>
          </div>
          {editing?.kind === 'new' && (
            <NarrativeForm
              onCancel={() => setEditing(null)}
              onSubmit={async (input) => { await api.createNarrative(input); setEditing(null); await load(); }}
            />
          )}
          {narratives.map((n) =>
            editing?.kind === 'edit' && editing.id === n.id ? (
              <NarrativeForm
                key={n.id}
                initial={n}
                onCancel={() => setEditing(null)}
                onSubmit={async (input) => { await api.updateNarrative(n.id, input); setEditing(null); await load(); }}
              />
            ) : (
              <div className="card" key={n.id}>
                <div className="row spread">
                  <strong>{n.title}</strong>
                  <div className="row">
                    <button onClick={() => setEditing({ kind: 'edit', id: n.id })}>수정</button>
                    <button className="danger" onClick={() => remove(() => api.deleteNarrative(n.id))}>삭제</button>
                  </div>
                </div>
                <p style={{ whiteSpace: 'pre-wrap' }}>{n.body.length > 200 ? `${n.body.slice(0, 200)}…` : n.body}</p>
              </div>
            ),
          )}
          {narratives.length === 0 && !editing && <p className="muted">아직 자유 서술이 없어요.</p>}
        </>
      )}
    </div>
  );
}
