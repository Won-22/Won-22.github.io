import { describe, it, expect } from 'vitest';
import { withAppLock } from '../appLock';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('withAppLock', () => {
  it('같은 지원서에 대한 임계 구역은 겹치지 않고 순서대로 실행된다', async () => {
    const log: string[] = [];
    const a = withAppLock('app1', async () => {
      log.push('a-start');
      await sleep(20);
      log.push('a-end');
      return 'A';
    });
    const b = withAppLock('app1', async () => {
      log.push('b-start');
      await sleep(5);
      log.push('b-end');
      return 'B';
    });
    await expect(Promise.all([a, b])).resolves.toEqual(['A', 'B']);
    expect(log).toEqual(['a-start', 'a-end', 'b-start', 'b-end']);
  });

  it('앞 임계 구역이 실패해도 다음 임계 구역은 실행된다', async () => {
    const first = withAppLock('app2', async () => {
      throw new Error('boom');
    });
    const second = withAppLock('app2', async () => 'ok');
    await expect(first).rejects.toThrow('boom');
    await expect(second).resolves.toBe('ok');
  });

  it('다른 지원서는 서로 기다리지 않는다', async () => {
    const log: string[] = [];
    const slow = withAppLock('app3', async () => {
      await sleep(30);
      log.push('slow');
    });
    const fast = withAppLock('app4', async () => {
      log.push('fast');
    });
    await Promise.all([slow, fast]);
    expect(log).toEqual(['fast', 'slow']);
  });
});
