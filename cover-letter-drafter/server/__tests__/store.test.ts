import { describe, it, expect, beforeEach } from 'vitest';
import { mkdtemp, readdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore, type Store } from '../store';
import type { Application, Experience } from '../../shared/types';

const exp = (id: string): Experience => ({
  id, title: `경험 ${id}`, period: '', situation: '', task: '', action: '',
  result: '', learned: '', tags: [], updatedAt: '2026-01-01T00:00:00.000Z',
});
const app = (id: string, updatedAt: string): Application => ({
  id, company: '회사', role: '직무', posting: '', createdAt: updatedAt, updatedAt, questions: [],
});

let dir: string;
let store: Store;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cl-store-'));
  store = createStore(dir);
  await store.ensure();
});

describe('store', () => {
  it('파일이 없으면 빈 배열을 돌려준다', async () => {
    expect(await store.listExperiences()).toEqual([]);
    expect(await store.listNarratives()).toEqual([]);
    expect(await store.listApplications()).toEqual([]);
  });

  it('경험을 저장하고 다시 읽는다', async () => {
    await store.saveExperiences([exp('a'), exp('b')]);
    expect((await store.listExperiences()).map((e) => e.id)).toEqual(['a', 'b']);
  });

  it('저장 후 .tmp 파일이 남지 않는다', async () => {
    await store.saveExperiences([exp('a')]);
    const files = await readdir(dir);
    expect(files.filter((f) => f.endsWith('.tmp'))).toEqual([]);
    expect(JSON.parse(await readFile(join(dir, 'experiences.json'), 'utf8'))).toHaveLength(1);
  });

  it('지원서를 저장·조회·목록(최신순)·삭제한다', async () => {
    await store.saveApplication(app('old', '2026-01-01T00:00:00.000Z'));
    await store.saveApplication(app('new', '2026-02-01T00:00:00.000Z'));
    expect((await store.getApplication('old'))?.company).toBe('회사');
    expect((await store.listApplications()).map((a) => a.id)).toEqual(['new', 'old']);
    await store.deleteApplication('old');
    expect(await store.getApplication('old')).toBeNull();
  });

  it('경로 조작이 들어간 id는 거부한다', async () => {
    await expect(store.getApplication('../x')).rejects.toThrow();
  });
});
