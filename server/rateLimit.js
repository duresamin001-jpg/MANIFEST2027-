// Lightweight sliding-window rate limiter to protect against spam/flooding.
const WINDOW_MS = 60_000;
const MAX_WRITES_PER_MIN = 80;
const MAX_READS_PER_MIN = 240;

const buckets = new Map();

export function getClientIp(headers = {}) {
  const fwd =
    headers['x-nf-client-connection-ip'] ||
    headers['x-forwarded-for'] ||
    headers['x-real-ip'] ||
    '';
  const first = String(fwd).split(',')[0].trim();
  return first || 'local';
}

export function checkRateLimit(ip, method = 'GET') {
  const isWrite = method !== 'GET' && method !== 'HEAD';
  const limit = isWrite ? MAX_WRITES_PER_MIN : MAX_READS_PER_MIN;
  const key = `${ip}:${isWrite ? 'w' : 'r'}`;
  const now = Date.now();

  let list = buckets.get(key) || [];
  list = list.filter((ts) => now - ts < WINDOW_MS);
  if (list.length >= limit) {
    buckets.set(key, list);
    return { allowed: false, retryAfterSec: 30 };
  }
  list.push(now);
  buckets.set(key, list);

  // Prevent unbounded map growth across warm serverless invocations
  if (buckets.size > 1000) {
    const oldestKey = buckets.keys().next().value;
    if (oldestKey) buckets.delete(oldestKey);
  }
  return { allowed: true };
}
