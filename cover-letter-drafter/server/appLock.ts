// 지원서 단위 직렬화 잠금. 같은 appId의 임계 구역은 하나씩 실행된다.
const chains = new Map<string, Promise<void>>();

export function withAppLock<T>(appId: string, fn: () => Promise<T>): Promise<T> {
  const prev = chains.get(appId) ?? Promise.resolve();
  const run = prev.then(fn);
  const tail = run.then(
    () => undefined,
    () => undefined,
  );
  chains.set(appId, tail);
  void tail.then(() => {
    if (chains.get(appId) === tail) chains.delete(appId);
  });
  return run;
}
