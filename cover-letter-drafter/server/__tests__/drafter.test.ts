import { describe, it, expect, beforeEach, vi, type Mock } from 'vitest';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore, type Store } from '../store';
import { createDrafter } from '../drafter';
import { withAppLock } from '../appLock';
import { NotFoundError, ValidationError } from '../errors';
import type { ClaudeRunner } from '../claudeRunner';
import type { Application, Experience } from '../../shared/types';

const exp: Experience = {
  id: 'e1', title: '동아리', period: '', situation: '상황', task: '', action: '행동',
  result: '', learned: '', tags: [], updatedAt: '',
};

function makeApp(charLimit = 10): Application {
  return {
    id: 'a1', company: '회사', role: '직무', posting: '', createdAt: '', updatedAt: '',
    questions: [{ id: 'q1', prompt: '협업 경험', charLimit, pinnedExperienceIds: [], versions: [], selectedVersion: null }],
  };
}

const reply = (text: string, ids: string[] = ['e1']) => JSON.stringify({ text, usedExperienceIds: ids });

let store: Store;
let run: Mock<ClaudeRunner["run"]>;
let runner: ClaudeRunner;

beforeEach(async () => {
  store = createStore(await mkdtemp(join(tmpdir(), 'cl-drafter-')));
  await store.ensure();
  await store.saveExperiences([exp]);
  run = vi.fn();
  runner = { run, checkInstalled: async () => true };
});

describe('drafter.draft', () => {
  it('한도 이내면 1회 호출하고 버전을 저장한다', async () => {
    await store.saveApplication(makeApp(10));
    run.mockResolvedValueOnce(reply('다섯글자다'));
    const { version, question } = await createDrafter(store, runner).draft('a1', 'q1');
    expect(run).toHaveBeenCalledTimes(1);
    expect(version).toMatchObject({ text: '다섯글자다', charCount: 5, usedExperienceIds: ['e1'], feedback: null, overLimit: false });
    expect(question.selectedVersion).toBe(0);
    const saved = await store.getApplication('a1');
    expect(saved?.questions[0].versions).toHaveLength(1);
  });

  it('한도 초과면 축약을 1회 요청하고, 처음 쓴 경험 목록을 유지한다', async () => {
    await store.saveApplication(makeApp(5));
    run.mockResolvedValueOnce(reply('열한글자가넘는긴글입니다')).mockResolvedValueOnce(JSON.stringify({ text: '짧은글' }));
    const { version } = await createDrafter(store, runner).draft('a1', 'q1');
    expect(run).toHaveBeenCalledTimes(2);
    expect(run.mock.calls[1][0]).toContain('5자 이내');
    expect(version).toMatchObject({ text: '짧은글', usedExperienceIds: ['e1'], overLimit: false });
  });

  it('축약 후에도 초과면 overLimit: true', async () => {
    await store.saveApplication(makeApp(3));
    run.mockResolvedValueOnce(reply('아주긴글입니다')).mockResolvedValueOnce(JSON.stringify({ text: '여전히긴글' }));
    const { version } = await createDrafter(store, runner).draft('a1', 'q1');
    expect(run).toHaveBeenCalledTimes(2);
    expect(version.overLimit).toBe(true);
  });

  it('축약 응답이 JSON이 아니면 원문을 유지한다', async () => {
    await store.saveApplication(makeApp(5));
    run.mockResolvedValueOnce(reply('열한글자가넘는긴글입니다')).mockResolvedValueOnce('죄송하지만 줄일 수 없습니다');
    const { version } = await createDrafter(store, runner).draft('a1', 'q1');
    expect(version).toMatchObject({ text: '열한글자가넘는긴글입니다', overLimit: true });
  });

  it('축약 결과가 원문보다 길면 원문을 유지한다', async () => {
    await store.saveApplication(makeApp(5));
    run.mockResolvedValueOnce(reply('열한글자가넘는긴글입니다')).mockResolvedValueOnce(JSON.stringify({ text: '열한글자가넘는긴글입니다더길어졌다' }));
    const { version } = await createDrafter(store, runner).draft('a1', 'q1');
    expect(version).toMatchObject({ text: '열한글자가넘는긴글입니다', overLimit: true });
  });

  it('피드백이 있으면 이전 글과 피드백을 넣어 다시 쓰고, 새 버전을 선택한다', async () => {
    await store.saveApplication(makeApp(20));
    run.mockResolvedValueOnce(reply('첫 초안')).mockResolvedValueOnce(reply('두번째 초안'));
    const drafter = createDrafter(store, runner);
    await drafter.draft('a1', 'q1');
    const { version, question } = await drafter.draft('a1', 'q1', '  더 구체적으로  ');
    expect(run.mock.calls[1][0]).toContain('첫 초안');
    expect(run.mock.calls[1][0]).toContain('더 구체적으로');
    expect(version.feedback).toBe('더 구체적으로');
    expect(question.versions).toHaveLength(2);
    expect(question.selectedVersion).toBe(1);
  });

  it('지원서나 문항이 없으면 NotFoundError', async () => {
    const drafter = createDrafter(store, runner);
    await expect(drafter.draft('nope', 'q1')).rejects.toBeInstanceOf(NotFoundError);
    await store.saveApplication(makeApp());
    await expect(drafter.draft('a1', 'nope')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('문항이 비었거나 한도가 0 이하면 ValidationError', async () => {
    const app = makeApp(0);
    await store.saveApplication(app);
    await expect(createDrafter(store, runner).draft('a1', 'q1')).rejects.toBeInstanceOf(ValidationError);
  });

  it('Claude 호출 중에는 잠금을 잡지 않고, 저장 단계에서만 지원서 잠금을 기다린다', async () => {
    await store.saveApplication(makeApp(20));
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const holder = withAppLock('a1', () => gate);
    run.mockResolvedValueOnce(reply('초안'));
    const pending = createDrafter(store, runner).draft('a1', 'q1');

    // 잠금이 잡혀 있어도 Claude 호출은 시작되어야 한다.
    for (let i = 0; i < 100 && run.mock.calls.length === 0; i++) await new Promise((r) => setTimeout(r, 5));
    expect(run).toHaveBeenCalledTimes(1);
    // 잠금이 풀리기 전에는 저장되지 않는다.
    await new Promise((r) => setTimeout(r, 20));
    expect((await store.getApplication('a1'))!.questions[0].versions).toHaveLength(0);

    release();
    await holder;
    const { version } = await pending;
    expect(version.text).toBe('초안');
    expect((await store.getApplication('a1'))!.questions[0].versions).toHaveLength(1);
  });

  it('내 이야기가 비어 있으면 ValidationError', async () => {
    await store.saveExperiences([]);
    await store.saveApplication(makeApp());
    await expect(createDrafter(store, runner).draft('a1', 'q1')).rejects.toBeInstanceOf(ValidationError);
    expect(run).not.toHaveBeenCalled();
  });

  describe('AI 티 고쳐 쓰기', () => {
    const tone = '귀사에 기여하겠습니다.'; // 걸린 표현 2개
    it('걸린 표현이 있으면 1회 고쳐 쓰고 처음 쓴 경험 목록을 유지한다', async () => {
      await store.saveApplication(makeApp(50));
      run.mockResolvedValueOnce(reply(tone)).mockResolvedValueOnce(JSON.stringify({ text: '토스 결제팀에서 알림부터 맡겠다.' }));
      const { version } = await createDrafter(store, runner).draft('a1', 'q1');
      expect(run).toHaveBeenCalledTimes(2);
      expect(run.mock.calls[1][0]).toContain('고칠 표현');
      expect(version).toMatchObject({ text: '토스 결제팀에서 알림부터 맡겠다.', usedExperienceIds: ['e1'] });
    });

    it('고친 글이 JSON이 아니면 원문을 유지한다', async () => {
      await store.saveApplication(makeApp(50));
      run.mockResolvedValueOnce(reply(tone)).mockResolvedValueOnce('고칠 수 없습니다');
      const { version } = await createDrafter(store, runner).draft('a1', 'q1');
      expect(run).toHaveBeenCalledTimes(2);
      expect(version.text).toBe(tone);
    });

    it('걸린 표현이 줄지 않으면 원문을 유지한다', async () => {
      await store.saveApplication(makeApp(50));
      run.mockResolvedValueOnce(reply(tone)).mockResolvedValueOnce(JSON.stringify({ text: '귀사의 귀사에 기여하고 싶습니다.' }));
      const { version } = await createDrafter(store, runner).draft('a1', 'q1');
      expect(version.text).toBe(tone);
    });

    it('고친 뒤 한도를 넘으면 줄이기까지 3회 호출한다', async () => {
      await store.saveApplication(makeApp(12));
      run
        .mockResolvedValueOnce(reply(tone))
        .mockResolvedValueOnce(JSON.stringify({ text: '토스 결제팀에서 오류 알림부터 맡겠다.' }))
        .mockResolvedValueOnce(JSON.stringify({ text: '결제 알림부터 맡겠다.' }));
      const { version } = await createDrafter(store, runner).draft('a1', 'q1');
      expect(run).toHaveBeenCalledTimes(3);
      expect(run.mock.calls[2][0]).toContain('12자 이내');
      expect(version).toMatchObject({ text: '결제 알림부터 맡겠다.', overLimit: false });
    });
  });
});
