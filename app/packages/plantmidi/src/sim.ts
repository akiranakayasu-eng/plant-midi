// Simulated plant signal: slow drifts plus occasional "touch" bursts. Deterministic from (seed, t), so tests and demos repeat.
const hash = (n: number): number => { let x = Math.imul(n | 0, 0x9e3779b1) ^ 0x85ebca6b; x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d); x ^= x >>> 12; return ((x >>> 0) % 100000) / 100000; };
const smooth = (seed: number, t: number, period: number): number => {
  const k = Math.floor(t / period), f = t / period - k, u = f * f * (3 - 2 * f);
  return hash(seed * 7919 + k) * (1 - u) + hash(seed * 7919 + k + 1) * u;
};
/** 0..1 value of simulated channel `ch` at time t seconds. `activity` 0..1 scales how lively it is. */
export function simValue(seed: number, ch: number, t: number, activity = 0.6): number {
  const s = seed * 131 + ch * 17;
  const slow = smooth(s, t, 9), mid = smooth(s + 1, t, 2.3), fast = smooth(s + 2, t, 0.45);
  const burst = smooth(s + 3, t, 6) > 0.8 ? 1 : 0;
  return Math.max(0, Math.min(1, 0.35 * slow + activity * (0.3 * mid + 0.15 * fast) + 0.2 * burst * mid));
}
