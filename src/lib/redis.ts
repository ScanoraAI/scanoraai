/**
 * redis.ts  —  Shared Redis client factory
 *
 * Uses ioredis under the hood (BullMQ's peer dependency).
 * Call createRedisClient() to get a connected client.
 * Always call redis.quit() when done with a short-lived client.
 *
 * For long-lived connections (e.g. BullMQ workers), pass the connection
 * config object directly to the Queue/Worker constructor — BullMQ manages
 * its own connection pool.
 */

import Redis from 'ioredis';

let _singleton: Redis | null = null;

export function createRedisClient(): Redis {
  // For short-lived use (rate-limiting, cache checks), return a new client.
  // The caller is responsible for calling .quit().
  return new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
    maxRetriesPerRequest: 3,
    enableReadyCheck: false,
    lazyConnect: false,
  });
}

/**
 * Singleton client for long-lived use in SSR/API.
 * Automatically reconnects on failure.
 */
export function getRedisClient(): Redis {
  if (!_singleton || _singleton.status === 'end') {
    _singleton = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
      maxRetriesPerRequest: null, // retry forever (required for BullMQ)
      enableReadyCheck: false,
      lazyConnect: false,
    });
    _singleton.on('error', (err) => {
      console.error('[Redis] connection error:', err);
    });
  }
  return _singleton;
}

/**
 * Simple cache helpers.
 * get() returns null on cache miss or error (fail-open).
 */
export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const redis = getRedisClient();
    const raw = await redis.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function cacheSet(
  key: string,
  value: unknown,
  ttlSeconds = 300,
): Promise<void> {
  try {
    const redis = getRedisClient();
    await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch {
    // fail-open: if Redis is down, we just skip the cache
  }
}

export async function cacheDel(key: string): Promise<void> {
  try {
    const redis = getRedisClient();
    await redis.del(key);
  } catch {
    // fail-open
  }
}
