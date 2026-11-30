import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore, type Store } from '../store';
import { createApp } from '../routes';
import { ClaudeError } from '../claudeRunner';
import { ValidationError } from '../errors';
import type { Drafter } from '../drafter';

let store: Store;
let draft: ReturnType<typeof vi.fn>;
let app: ReturnType<typeof createApp>;

beforeEach(async () => {
  store = createStore(await mkdtemp(join(tmpdir(), 'cl-routes-')));
  await store.ensure();
  draft = vi.fn();
  app = createApp({ store, drafter: { draft } as Drafter, runner: { checkInstalled: async () => true } });
});

describe('experiences', () => {
  it('추가·조회·수정·삭제', async () => {
    const created = await request(app).post('/api/experiences').send({ title: '동아리', tags: ['협업'] }).expect(201);
    expect(created.body).toMatchObject({ title: '동아리', situation: '', tags: ['협업'] });
    const id = created.body.id;
    await request(app).put(`/api/experiences/${id}`).send({ title: '동아리 회장' }).expect(200);
    const list = await request(app).get('/api/experiences').expect(200);
    expect(list.body[0].title).toBe('동아리 회장');
    await request(app).delete(`/api/experiences/${id}`).expect(204);
    expect((await request(app).get('/api/experiences')).body).toEqual([]);
  });

  it('제목이 없으면 400', async () => {
    const res = await request(app).post('/api/experiences').send({ title: '  ' }).expect(400);
    expect(res.body.error).toBeTruthy();
  });

  it('없는 id 수정은 404', async () => {
    await request(app).put('/api/experiences/nope').send({ title: 'x' }).expect(404);
  });
});

describe('narratives', () => {
  it('추가·수정·삭제', async () => {
    const created = await request(app).post('/api/narratives').send({ title: '가치관', body: '정직' }).expect(201);
    await request(app).put(`/api/narratives/${created.body.id}`).send({ body: '정직과 끈기' }).expect(200);
    expect((await request(app).get('/api/narratives')).body[0]).toMatchObject({ title: '가치관', body: '정직과 끈기' });
    await request(app).delete(`/api/narratives/${created.body.id}`).expect(204);
  });
});

describe('applications', () => {
  it('생성 → 문항 추가(PUT) → 조회 → 삭제', async () => {
    const created = await request(app).post('/api/applications').send({ company: '토스', role: '백엔드' }).expect(201);
    const id = created.body.id;
    expect(created.body.questions).toEqual([]);

    const put = await request(app)
      .put(`/api/applications/${id}`)
      .send({
        company: '토스', role: '백엔드', posting: '공고',
        questions: [{
          prompt: '협업', charLimit: '500',
          versions: [{ text: '가나다', charCount: 99, usedExperienceIds: [], feedback: null, overLimit: true, createdAt: 't' }],
          selectedVersion: 0,
        }],
      })
      .expect(200);
    const q = put.body.questions[0];
    expect(q.id).toBeTruthy();
    expect(q.charLimit).toBe(500);
    expect(q.pinnedExperienceIds).toEqual([]);
    expect(q.versions[0]).toMatchObject({ charCount: 3, overLimit: false });

    expect((await request(app).get(`/api/applications/${id}`)).body.posting).toBe('공고');
    expect((await request(app).get('/api/applications')).body).toHaveLength(1);
    await request(app).delete(`/api/applications/${id}`).expect(204);
    await request(app).get(`/api/applications/${id}`).expect(404);
  });

  it('오래된 문항 목록으로 PUT해도 서버에 새로 저장된 버전을 보존하고 그 버전을 선택한다', async () => {
    const created = await request(app).post('/api/applications').send({ company: '토스', role: '백엔드' }).expect(201);
    const id = created.body.id;
    const stored = (await store.getApplication(id))!;
    stored.questions = [{
      id: 'q1', prompt: '협업', charLimit: 100, pinnedExperienceIds: [], selectedVersion: 1,
      versions: [
        { text: '첫째', charCount: 2, usedExperienceIds: [], feedback: null, overLimit: false, createdAt: 't1' },
        { text: '둘째', charCount: 2, usedExperienceIds: [], feedback: null, overLimit: false, createdAt: 't2' },
      ],
    }];
    await store.saveApplication(stored);

    const put = await request(app)
      .put(`/api/applications/${id}`)
      .send({
        company: '토스', role: '백엔드',
        questions: [{
          id: 'q1', prompt: '협업', charLimit: 100, selectedVersion: 0,
          versions: [{ text: '첫째', charCount: 2, usedExperienceIds: [], feedback: null, overLimit: false, createdAt: 't1' }],
        }],
      })
      .expect(200);
    const q = put.body.questions[0];
    expect(q.versions.map((v: { text: string }) => v.text)).toEqual(['첫째', '둘째']);
    expect(q.selectedVersion).toBe(1);
    expect((await store.getApplication(id))!.questions[0].versions).toHaveLength(2);
  });

  it('회사나 직무가 없으면 400', async () => {
    await request(app).post('/api/applications').send({ company: '토스' }).expect(400);
  });
});

describe('draft', () => {
  it('drafter 결과를 돌려준다', async () => {
    draft.mockResolvedValue({ version: { text: '초안' }, question: { id: 'q1' } });
    const res = await request(app).post('/api/applications/a1/questions/q1/draft').send({ feedback: '짧게' }).expect(200);
    expect(draft).toHaveBeenCalledWith('a1', 'q1', '짧게');
    expect(res.body.version.text).toBe('초안');
  });

  it('ValidationError는 400', async () => {
    draft.mockRejectedValue(new ValidationError('내 이야기를 먼저 입력하세요.'));
    const res = await request(app).post('/api/applications/a1/questions/q1/draft').send({}).expect(400);
    expect(res.body.error).toContain('내 이야기');
  });

  it('ClaudeError는 502와 code', async () => {
    draft.mockRejectedValue(new ClaudeError('AUTH', '로그인하세요'));
    const res = await request(app).post('/api/applications/a1/questions/q1/draft').send({}).expect(502);
    expect(res.body).toEqual({ error: '로그인하세요', code: 'AUTH' });
  });
});

describe('health', () => {
  it('설치 여부를 돌려준다', async () => {
    expect((await request(app).get('/api/health/claude')).body).toEqual({ installed: true });
  });
});

describe('Host 검사 (DNS rebinding 방지)', () => {
  it('허용되지 않은 Host는 403', async () => {
    const res = await request(app).get('/api/experiences').set('Host', 'evil.example').expect(403);
    expect(res.body.error).toBeTruthy();
  });
  it('localhost·127.0.0.1은 포트와 무관하게 통과', async () => {
    await request(app).get('/api/experiences').set('Host', 'localhost:5183').expect(200);
    await request(app).get('/api/experiences').set('Host', '127.0.0.1:3101').expect(200);
  });
});
