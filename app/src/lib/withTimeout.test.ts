import { withTimeout } from './withTimeout';

test('gives the value when the promise settles in time', async () => {
  await expect(withTimeout(Promise.resolve(42), 1000)).resolves.toBe(42);
});

test('gives null when the promise never settles', async () => {
  jest.useFakeTimers();
  const pending = withTimeout(new Promise<number>(() => {}), 1000);
  jest.advanceTimersByTime(1000);
  await expect(pending).resolves.toBeNull();
  jest.useRealTimers();
});

test('passes a rejection through', async () => {
  await expect(withTimeout(Promise.reject(new Error('no fix')), 1000)).rejects.toThrow('no fix');
});
