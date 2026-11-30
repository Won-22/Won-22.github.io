import { describe, it, expect, vi } from 'vitest';
import { EventEmitter } from 'node:events';
import { createClaudeRunner, ClaudeError } from '../claudeRunner';

interface FakeChild extends EventEmitter {
  stdout: EventEmitter;
  stderr: EventEmitter;
  stdin: EventEmitter & { written: string; end(s?: string): void };
  kill: ReturnType<typeof vi.fn>;
}
type Call = { cmd: string; args: string[]; opts: { env: NodeJS.ProcessEnv; cwd: string }; child: FakeChild };

function fakeSpawn(behavior: (child: FakeChild, call: Call) => void) {
  const calls: Call[] = [];
  const fn = ((cmd: string, args: string[], opts: Call['opts']) => {
    const child = new EventEmitter() as FakeChild;
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    child.stdin = Object.assign(new EventEmitter(), {
      written: '',
      end(s?: string) {
        this.written = s ?? '';
      },
    });
    child.kill = vi.fn();
    const call = { cmd, args, opts, child };
    calls.push(call);
    setImmediate(() => behavior(child, call));
    return child;
  }) as unknown as typeof import('node:child_process').spawn;
  return { fn, calls };
}

const ok = (result: string) => (child: FakeChild) => {
  child.stdout.emit('data', JSON.stringify({ type: 'result', is_error: false, result }));
  child.emit('close', 0);
};

describe('claudeRunner.run', () => {
  it('result 필드를 돌려주고, 올바른 인자·stdin·env로 실행한다', async () => {
    const { fn, calls } = fakeSpawn(ok('응답'));
    const runner = createClaudeRunner({ spawnFn: fn, env: { PATH: '/bin', ANTHROPIC_API_KEY: 'sk-x', ANTHROPIC_AUTH_TOKEN: 't', CLAUDE_CODE_USE_BEDROCK: '1', CLAUDE_CODE_USE_VERTEX: '1' } });
    await expect(runner.run('프롬프트', '시스템')).resolves.toBe('응답');
    const c = calls[0];
    expect(c.cmd).toBe('claude');
    expect(c.args).toEqual([
      '-p', '--output-format', 'json', '--tools', '', '--no-session-persistence',
      '--strict-mcp-config', '--setting-sources', 'project', '--system-prompt', '시스템',
    ]);
    expect(c.child.stdin.written).toBe('프롬프트');
    expect(c.opts.env.ANTHROPIC_API_KEY).toBeUndefined();
    expect(c.opts.env.ANTHROPIC_AUTH_TOKEN).toBeUndefined();
    expect(c.opts.env.CLAUDE_CODE_USE_BEDROCK).toBeUndefined();
    expect(c.opts.env.CLAUDE_CODE_USE_VERTEX).toBeUndefined();
    expect(c.opts.env.PATH).toBe('/bin');
  });

  it('ENOENT면 NOT_INSTALLED', async () => {
    const { fn } = fakeSpawn((child) => child.emit('error', Object.assign(new Error('x'), { code: 'ENOENT' })));
    await expect(createClaudeRunner({ spawnFn: fn }).run('p', 's')).rejects.toMatchObject({ code: 'NOT_INSTALLED' });
  });

  it('is_error이고 로그인 관련 메시지면 AUTH', async () => {
    const { fn } = fakeSpawn((child) => {
      child.stdout.emit('data', JSON.stringify({ is_error: true, result: 'Not logged in · Please run /login' }));
      child.emit('close', 1);
    });
    await expect(createClaudeRunner({ spawnFn: fn }).run('p', 's')).rejects.toMatchObject({ code: 'AUTH' });
  });

  it('종료 코드가 0이 아니면 FAILED', async () => {
    const { fn } = fakeSpawn((child) => {
      child.stderr.emit('data', 'boom');
      child.emit('close', 2);
    });
    const err = await createClaudeRunner({ spawnFn: fn }).run('p', 's').catch((e) => e);
    expect(err).toBeInstanceOf(ClaudeError);
    expect(err.code).toBe('FAILED');
    expect(err.message).toContain('boom');
  });

  it('stdin에 EPIPE가 나도 죽지 않고 close 결과로 정리된다', async () => {
    const { fn } = fakeSpawn((child) => {
      child.stdin.emit('error', Object.assign(new Error('write EPIPE'), { code: 'EPIPE' }));
      child.stderr.emit('data', 'exited early');
      child.emit('close', 1);
    });
    const err = await createClaudeRunner({ spawnFn: fn }).run('p', 's').catch((e) => e);
    expect(err).toBeInstanceOf(ClaudeError);
    expect(err.code).toBe('FAILED');
  });

  it('시간 초과면 프로세스를 죽이고 TIMEOUT', async () => {
    const { fn, calls } = fakeSpawn(() => {});
    await expect(createClaudeRunner({ spawnFn: fn, timeoutMs: 20 }).run('p', 's')).rejects.toMatchObject({ code: 'TIMEOUT' });
    expect(calls[0].child.kill).toHaveBeenCalled();
  });

  it('타임아웃된 프로세스가 close되기 전에는 다음 실행을 시작하지 않는다', async () => {
    let n = 0;
    const { fn, calls } = fakeSpawn((child) => {
      if (n++ === 0) {
        child.kill = vi.fn(() => setTimeout(() => child.emit('close', null), 50));
      } else {
        ok('r2')(child);
      }
    });
    const runner = createClaudeRunner({ spawnFn: fn, timeoutMs: 20, killGraceMs: 1000 });
    const first = runner.run('a', 's');
    const second = runner.run('b', 's');
    await expect(first).rejects.toMatchObject({ code: 'TIMEOUT' });
    expect(calls).toHaveLength(1);
    await expect(second).resolves.toBe('r2');
    expect(calls).toHaveLength(2);
  });

  it('SIGTERM 후 killGraceMs 안에 닫히지 않으면 SIGKILL을 보내고 다음 실행을 시작한다', async () => {
    let n = 0;
    const { fn, calls } = fakeSpawn((child) => {
      if (n++ === 0) return;
      ok('r2')(child);
    });
    const runner = createClaudeRunner({ spawnFn: fn, timeoutMs: 20, killGraceMs: 30 });
    const first = runner.run('a', 's');
    const second = runner.run('b', 's');
    await expect(first).rejects.toMatchObject({ code: 'TIMEOUT' });
    expect(calls[0].child.kill).toHaveBeenCalledWith('SIGTERM');
    await expect(second).resolves.toBe('r2');
    expect(calls[0].child.kill).toHaveBeenCalledWith('SIGKILL');
  });

  it('한 번에 하나씩 실행한다 (앞 호출이 실패해도 다음이 실행된다)', async () => {
    let active = 0;
    let maxActive = 0;
    let n = 0;
    const { fn } = fakeSpawn((child) => {
      active++;
      maxActive = Math.max(maxActive, active);
      const i = n++;
      setTimeout(() => {
        active--;
        if (i === 0) child.emit('close', 1);
        else ok(`r${i}`)(child);
      }, 5);
    });
    const runner = createClaudeRunner({ spawnFn: fn });
    const results = await Promise.allSettled([runner.run('a', 's'), runner.run('b', 's'), runner.run('c', 's')]);
    expect(maxActive).toBe(1);
    expect(results.map((r) => r.status)).toEqual(['rejected', 'fulfilled', 'fulfilled']);
  });
});

describe('claudeRunner.checkInstalled', () => {
  it('--version이 0으로 끝나면 true', async () => {
    const { fn, calls } = fakeSpawn((child) => child.emit('close', 0));
    await expect(createClaudeRunner({ spawnFn: fn }).checkInstalled()).resolves.toBe(true);
    expect(calls[0].args).toEqual(['--version']);
  });
  it('ENOENT면 false', async () => {
    const { fn } = fakeSpawn((child) => child.emit('error', Object.assign(new Error('x'), { code: 'ENOENT' })));
    await expect(createClaudeRunner({ spawnFn: fn }).checkInstalled()).resolves.toBe(false);
  });
});
