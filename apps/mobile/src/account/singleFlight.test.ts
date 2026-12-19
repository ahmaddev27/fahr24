import { describe, expect, it, vi } from 'vitest';
import { singleFlight } from './singleFlight';

describe('singleFlight', () => {
  it('ignores calls while one is running and allows the next afterwards', async () => {
    let release!: () => void;
    const task = vi.fn(() => new Promise<void>((resolve) => (release = resolve)));
    const guarded = singleFlight(task);
    const first = guarded();
    await guarded();
    expect(task).toHaveBeenCalledTimes(1);
    release();
    await first;
    const second = guarded();
    release();
    await second;
    expect(task).toHaveBeenCalledTimes(2);
  });

  it('releases the guard when the task throws', async () => {
    const task = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValue(undefined);
    const guarded = singleFlight(task);
    await expect(guarded()).rejects.toThrow('x');
    await guarded();
    expect(task).toHaveBeenCalledTimes(2);
  });
});
