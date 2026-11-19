/** Yield a browser task, not just a microtask, so paint and input can run. */
export function yieldToInterface(): Promise<void> {
  // A boosted scheduler.yield continuation can starve ordinary timers/CDP tasks
  // across a long batch. Posted messages share the ordinary task queue fairly.
  if (typeof MessageChannel !== 'undefined')
    return new Promise((resolve) => {
      const channel = new MessageChannel();
      channel.port1.onmessage = () => {
        channel.port1.close();
        channel.port2.close();
        resolve();
      };
      channel.port2.postMessage(null);
    });
  return new Promise((resolve) => setTimeout(resolve, 0));
}
export function* cooperativeMap<T, R>(
  items: readonly T[],
  map: (item: T, index: number) => R,
): Generator<void, R[]> {
  const result: R[] = [];
  for (let i = 0; i < items.length; i++) {
    yield;
    result.push(map(items[i], i));
  }
  return result;
}
export function runImmediately<T>(steps: Generator<void, T>): T {
  let result = steps.next();
  while (!result.done) result = steps.next();
  return result.value;
}
export async function runCooperatively<T>(
  steps: Generator<void, T>,
  yieldTask = yieldToInterface,
  budgetMs = 12,
): Promise<T> {
  await yieldTask();
  let start = performance.now();
  try {
    while (true) {
      const step = steps.next();
      if (step.done) return step.value;
      if (performance.now() - start >= budgetMs) {
        await yieldTask();
        start = performance.now();
      }
    }
  } finally {
    steps.return(undefined as never);
  }
}
