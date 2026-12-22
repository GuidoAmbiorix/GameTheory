import type { Redis } from '@upstash/redis'
import type { Kv } from './kv.js'

export const redisKv = (r: Redis): Kv => ({
  get: (key) => r.get(key),
  set: async (key, value, ttl) => void (ttl ? await r.set(key, value, { ex: ttl }) : await r.set(key, value)),
  del: async (key) => void (await r.del(key)),
  incr: async (key, ttl) => {
    // Las dos órdenes van en una transacción: un contador nunca queda sin caducidad.
    const [n] = await r.multi().incr(key).expire(key, ttl, 'NX').exec<[number, number]>()
    return n
  },
  expire: async (key, ttl) => void (ttl === null ? await r.persist(key) : await r.expire(key, ttl)),
  hgetall: async <T>(key: string) => ((await r.hgetall(key)) ?? {}) as Record<string, T>,
  hset: async (key, values) => void (await r.hset(key, values)),
  hsetnx: async (key, field, value) => (await r.hsetnx(key, field, value)) === 1,
  hdel: async (key, field) => void (await r.hdel(key, field)),
})
