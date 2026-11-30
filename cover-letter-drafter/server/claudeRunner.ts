import { spawn as nodeSpawn } from 'node:child_process';
import { tmpdir } from 'node:os';

export type ClaudeErrorCode = 'NOT_INSTALLED' | 'AUTH' | 'TIMEOUT' | 'FAILED';

export class ClaudeError extends Error {
  constructor(public code: ClaudeErrorCode, message: string) {
    super(message);
  }
}

export interface ClaudeRunner {
  run(prompt: string, systemPrompt: string): Promise<string>;
  checkInstalled(): Promise<boolean>;
}

interface RunnerOptions {
  spawnFn?: typeof nodeSpawn;
  timeoutMs?: number;
  killGraceMs?: number;
  command?: string;
  env?: NodeJS.ProcessEnv;
}

const AUTH_PATTERN = /log\s?in|auth|credential|401|api key/i;

export function createClaudeRunner(opts: RunnerOptions = {}): ClaudeRunner {
  const spawnFn = opts.spawnFn ?? nodeSpawn;
  const timeoutMs = opts.timeoutMs ?? 180_000;
  const killGraceMs = opts.killGraceMs ?? 5_000;
  const command = opts.command ?? 'claude';
  let queue: Promise<unknown> = Promise.resolve();

  function childEnv(): NodeJS.ProcessEnv {
    const env = { ...(opts.env ?? process.env) };
    for (const k of ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'CLAUDE_CODE_USE_BEDROCK', 'CLAUDE_CODE_USE_VERTEX']) delete env[k];
    return env;
  }

  // result: 호출자에게 돌려줄 결과. exited: 큐 슬롯을 놓아도 되는 시점(close 또는 SIGKILL 이후).
  function runOnce(prompt: string, systemPrompt: string): { result: Promise<string>; exited: Promise<void> } {
    let markExited!: () => void;
    const exited = new Promise<void>((r) => (markExited = r));
    const result = new Promise<string>((resolve, reject) => {
      const args = [
        '-p', '--output-format', 'json', '--tools', '', '--no-session-persistence',
        '--strict-mcp-config', '--setting-sources', 'project', '--system-prompt', systemPrompt,
      ];
      let child: ReturnType<typeof nodeSpawn>;
      try {
        child = spawnFn(command, args, { cwd: tmpdir(), env: childEnv(), stdio: ['pipe', 'pipe', 'pipe'] });
      } catch (err) {
        markExited();
        reject(new ClaudeError('FAILED', `Claude 실행 실패: ${(err as Error).message}`));
        return;
      }
      // EPIPE when claude exits before reading stdin; close/error handlers report the outcome.
      child.stdin?.on('error', () => {});
      let stdout = '';
      let stderr = '';
      let settled = false;
      let killTimer: ReturnType<typeof setTimeout> | undefined;
      const finish = (fn: () => void) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        fn();
      };
      const timer = setTimeout(() => {
        child.kill('SIGTERM');
        killTimer = setTimeout(() => {
          child.kill('SIGKILL');
          markExited();
        }, killGraceMs);
        finish(() => reject(new ClaudeError('TIMEOUT', `Claude 응답이 ${Math.round(timeoutMs / 1000)}초 안에 오지 않았습니다.`)));
      }, timeoutMs);

      child.stdout?.on('data', (d) => (stdout += String(d)));
      child.stderr?.on('data', (d) => (stderr += String(d)));
      child.on('error', (err: NodeJS.ErrnoException) => {
        clearTimeout(killTimer);
        markExited();
        finish(() =>
          reject(
            err.code === 'ENOENT'
              ? new ClaudeError('NOT_INSTALLED', 'Claude Code(claude 명령)를 찾을 수 없습니다. 설치 후 터미널에서 `claude --version`으로 확인하세요.')
              : new ClaudeError('FAILED', `Claude 실행 실패: ${err.message}`),
          ),
        );
      });
      child.on('close', (code: number | null) => {
        clearTimeout(killTimer);
        markExited();
        finish(() => {
          let parsed: { is_error?: boolean; result?: unknown } | null = null;
          try {
            parsed = JSON.parse(stdout);
          } catch {
            parsed = null;
          }
          if (code === 0 && parsed && !parsed.is_error && typeof parsed.result === 'string') {
            resolve(parsed.result);
            return;
          }
          const detail = String(parsed?.result ?? stderr ?? '').trim();
          if (AUTH_PATTERN.test(detail)) {
            reject(new ClaudeError('AUTH', '터미널에서 `claude`를 실행해 로그인하세요.'));
            return;
          }
          reject(new ClaudeError('FAILED', `Claude 실행 실패 (종료 코드 ${code}): ${detail.slice(0, 300)}`));
        });
      });
      child.stdin?.end(prompt);
    });
    return { result, exited };
  }

  return {
    run(prompt, systemPrompt) {
      const attempt = queue.then(() => runOnce(prompt, systemPrompt));
      queue = attempt.then(
        (r) => r.exited,
        () => undefined,
      );
      return attempt.then((r) => r.result);
    },
    checkInstalled() {
      return new Promise((resolve) => {
        const child = spawnFn(command, ['--version'], { env: childEnv(), stdio: ['ignore', 'ignore', 'ignore'] });
        child.on('error', () => resolve(false));
        child.on('close', (code: number | null) => resolve(code === 0));
      });
    },
  };
}
