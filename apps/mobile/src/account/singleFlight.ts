/** Ignores calls while a previous one is still running, so a double tap cannot start two runs. */
export function singleFlight(task: () => Promise<void>): () => Promise<void> {
  let running = false;
  return async () => {
    if (running) return;
    running = true;
    try {
      await task();
    } finally {
      running = false;
    }
  };
}
