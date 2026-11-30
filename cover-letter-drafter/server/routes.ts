import express, { type NextFunction, type Request, type Response } from 'express';
import { randomUUID } from 'node:crypto';
import type { Application, Experience, Narrative, Question, Version } from '../shared/types';
import { countWithSpaces } from '../shared/charCount';
import type { Store } from './store';
import type { Drafter } from './drafter';
import { ClaudeError, type ClaudeRunner } from './claudeRunner';
import { NotFoundError, ValidationError } from './errors';
import { withAppLock } from './appLock';

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const strArray = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const now = () => new Date().toISOString();

function requireText(value: string, label: string) {
  if (!value.trim()) throw new ValidationError(`${label}을(를) 입력하세요.`);
}

function normalizeExperience(body: Record<string, unknown>, prev?: Experience): Omit<Experience, 'id' | 'updatedAt'> {
  const pick = (k: keyof Experience) => (k in body ? str(body[k]) : str(prev?.[k]));
  const merged = {
    title: pick('title'), period: pick('period'), situation: pick('situation'), task: pick('task'),
    action: pick('action'), result: pick('result'), learned: pick('learned'),
    tags: 'tags' in body ? strArray(body.tags) : prev?.tags ?? [],
  };
  requireText(merged.title, '제목');
  return merged;
}

function normalizeNarrative(body: Record<string, unknown>, prev?: Narrative): Omit<Narrative, 'id' | 'updatedAt'> {
  const merged = {
    title: 'title' in body ? str(body.title) : prev?.title ?? '',
    body: 'body' in body ? str(body.body) : prev?.body ?? '',
  };
  requireText(merged.title, '제목');
  return merged;
}

function normalizeQuestion(raw: Record<string, unknown>): Question {
  const charLimit = Number(raw.charLimit) || 0;
  const versions: Version[] = (Array.isArray(raw.versions) ? raw.versions : []).map((v: Record<string, unknown>) => {
    const text = str(v.text);
    const charCount = countWithSpaces(text);
    return {
      text,
      charCount,
      usedExperienceIds: strArray(v.usedExperienceIds),
      feedback: typeof v.feedback === 'string' ? v.feedback : null,
      overLimit: charLimit > 0 && charCount > charLimit,
      createdAt: str(v.createdAt) || now(),
    };
  });
  const sel = raw.selectedVersion;
  const selectedVersion = typeof sel === 'number' && sel >= 0 && sel < versions.length ? sel : versions.length ? versions.length - 1 : null;
  return {
    id: str(raw.id) || randomUUID(),
    prompt: str(raw.prompt),
    charLimit,
    pinnedExperienceIds: strArray(raw.pinnedExperienceIds),
    versions,
    selectedVersion,
  };
}

// 클라이언트가 보낸 문항에 서버에만 있는 추가 버전(드래프트 중 저장된 것)이 있으면 뒤에 덧붙이고 마지막 버전을 선택한다.
function mergeQuestion(raw: Record<string, unknown>, serverById: Map<string, Question>): Question {
  const clientVersions: unknown[] = Array.isArray(raw.versions) ? raw.versions : [];
  const server = serverById.get(str(raw.id));
  if (!server || server.versions.length <= clientVersions.length) return normalizeQuestion(raw);
  const extra = server.versions.slice(clientVersions.length);
  return normalizeQuestion({
    ...raw,
    versions: [...clientVersions, ...extra],
    selectedVersion: clientVersions.length + extra.length - 1,
  });
}

interface Collection<T> {
  list(): Promise<T[]>;
  save(items: T[]): Promise<void>;
}

function collectionRouter<T extends { id: string; updatedAt: string }>(
  col: Collection<T>,
  normalize: (body: Record<string, unknown>, prev?: T) => Omit<T, 'id' | 'updatedAt'>,
) {
  const router = express.Router();
  router.get('/', async (_req, res) => {
    res.json(await col.list());
  });
  router.post('/', async (req, res) => {
    const items = await col.list();
    const item = { ...normalize(req.body ?? {}), id: randomUUID(), updatedAt: now() } as T;
    items.push(item);
    await col.save(items);
    res.status(201).json(item);
  });
  router.put('/:id', async (req, res) => {
    const items = await col.list();
    const idx = items.findIndex((i) => i.id === req.params.id);
    if (idx === -1) throw new NotFoundError('항목을 찾을 수 없습니다.');
    const item = { ...normalize(req.body ?? {}, items[idx]), id: items[idx].id, updatedAt: now() } as T;
    items[idx] = item;
    await col.save(items);
    res.json(item);
  });
  router.delete('/:id', async (req, res) => {
    const items = await col.list();
    await col.save(items.filter((i) => i.id !== req.params.id));
    res.status(204).end();
  });
  return router;
}

export function createApp(deps: { store: Store; drafter: Drafter; runner: Pick<ClaudeRunner, 'checkInstalled'> }) {
  const { store, drafter, runner } = deps;
  const app = express();
  // DNS rebinding 방지: 로컬 호스트 이름으로 들어온 요청만 허용한다.
  app.use((req, res, next) => {
    const hostname = (req.headers.host ?? '').replace(/:\d+$/, '').toLowerCase();
    if (hostname === '127.0.0.1' || hostname === 'localhost') return next();
    res.status(403).json({ error: '허용되지 않은 Host입니다.' });
  });
  app.use(express.json({ limit: '2mb' }));

  app.use('/api/experiences', collectionRouter<Experience>(
    { list: store.listExperiences, save: store.saveExperiences }, normalizeExperience,
  ));
  app.use('/api/narratives', collectionRouter<Narrative>(
    { list: store.listNarratives, save: store.saveNarratives }, normalizeNarrative,
  ));

  app.get('/api/applications', async (_req, res) => {
    res.json(await store.listApplications());
  });
  app.post('/api/applications', async (req, res) => {
    const body = req.body ?? {};
    const company = str(body.company);
    const role = str(body.role);
    requireText(company, '회사명');
    requireText(role, '직무');
    const t = now();
    const created: Application = { id: randomUUID(), company, role, posting: str(body.posting), createdAt: t, updatedAt: t, questions: [] };
    await store.saveApplication(created);
    res.status(201).json(created);
  });
  app.get('/api/applications/:id', async (req, res) => {
    const found = await store.getApplication(req.params.id);
    if (!found) throw new NotFoundError('지원서를 찾을 수 없습니다.');
    res.json(found);
  });
  app.put('/api/applications/:id', async (req, res) => {
    const updated = await withAppLock(req.params.id, async () => {
      const prev = await store.getApplication(req.params.id);
      if (!prev) throw new NotFoundError('지원서를 찾을 수 없습니다.');
      const body = req.body ?? {};
      const serverById = new Map(prev.questions.map((q) => [q.id, q]));
      const next: Application = {
        ...prev,
        company: 'company' in body ? str(body.company) : prev.company,
        role: 'role' in body ? str(body.role) : prev.role,
        posting: 'posting' in body ? str(body.posting) : prev.posting,
        questions: Array.isArray(body.questions)
          ? body.questions.map((raw: Record<string, unknown>) => mergeQuestion(raw, serverById))
          : prev.questions,
        updatedAt: now(),
      };
      requireText(next.company, '회사명');
      requireText(next.role, '직무');
      await store.saveApplication(next);
      return next;
    });
    res.json(updated);
  });
  app.delete('/api/applications/:id', async (req, res) => {
    await store.deleteApplication(req.params.id);
    res.status(204).end();
  });

  app.post('/api/applications/:id/questions/:qid/draft', async (req, res) => {
    const feedback = typeof req.body?.feedback === 'string' ? req.body.feedback : undefined;
    res.json(await drafter.draft(req.params.id, req.params.qid, feedback));
  });

  app.get('/api/health/claude', async (_req, res) => {
    res.json({ installed: await runner.checkInstalled() });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof NotFoundError) return void res.status(404).json({ error: err.message });
    if (err instanceof ValidationError) return void res.status(400).json({ error: err.message });
    if (err instanceof ClaudeError) return void res.status(502).json({ error: err.message, code: err.code });
    console.error(err);
    res.status(500).json({ error: '서버 오류가 발생했습니다.' });
  });

  return app;
}
