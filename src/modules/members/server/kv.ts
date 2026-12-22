// Lo mínimo que los miembros necesitan de Redis. La versión en memoria sirve para pruebas y para la app local.
export interface Kv {
  get<T>(key: string): Promise<T | null>
  set(key: string, value: unknown, ttl?: number): Promise<void>
  del(key: string): Promise<void>
  /** Suma uno; la caducidad se fija con el primer incremento. */
  incr(key: string, ttl: number): Promise<number>
  /** Fija la caducidad en segundos, o la quita con null. */
  expire(key: string, ttl: number | null): Promise<void>
  hgetall<T>(key: string): Promise<Record<string, T>>
  hset(key: string, values: Record<string, unknown>): Promise<void>
  /** Escribe solo si el campo no existe; devuelve si escribió. */
  hsetnx(key: string, field: string, value: unknown): Promise<boolean>
  hdel(key: string, field: string): Promise<void>
}

/** `saved` y `persist` permiten conservar los datos entre reinicios en la app local. */
export function memoryKv(now: () => number = Date.now, saved?: string, persist?: (json: string) => void): Kv {
  const data = new Map<string, { value: unknown; until: number | null }>(saved ? JSON.parse(saved) : [])
  const copy = <T>(v: T): T => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T))
  const until = (ttl?: number | null) => (ttl ? now() + ttl * 1000 : null)
  const live = (key: string) => {
    const e = data.get(key)
    if (e?.until && e.until <= now()) {
      data.delete(key)
      return undefined
    }
    return e
  }
  const hash = (key: string) => {
    let e = live(key)
    if (!e) data.set(key, (e = { value: {}, until: null }))
    return e.value as Record<string, unknown>
  }
  const kv: Kv = {
    get: async <T>(key: string) => (copy(live(key)?.value) as T) ?? null,
    set: async (key, value, ttl) => void data.set(key, { value: copy(value), until: until(ttl) }),
    del: async (key) => void data.delete(key),
    incr: async (key, ttl) => {
      const e = live(key) ?? { value: 0, until: until(ttl) }
      e.value = (e.value as number) + 1
      data.set(key, e)
      return e.value as number
    },
    expire: async (key, ttl) => {
      const e = live(key)
      if (e) e.until = until(ttl)
    },
    hgetall: async <T>(key: string) => copy((live(key)?.value ?? {}) as Record<string, T>),
    hset: async (key, values) => void Object.assign(hash(key), copy(values)),
    hsetnx: async (key, field, value) => {
      const h = hash(key)
      if (field in h) return false
      h[field] = copy(value)
      return true
    },
    hdel: async (key, field) => void delete hash(key)[field],
  }
  if (!persist) return kv
  const save = <A extends unknown[], R>(fn: (...a: A) => Promise<R>) => async (...a: A) => {
    const r = await fn(...a)
    persist(JSON.stringify([...data]))
    return r
  }
  return { ...kv, set: save(kv.set), del: save(kv.del), incr: save(kv.incr), expire: save(kv.expire), hset: save(kv.hset), hsetnx: save(kv.hsetnx), hdel: save(kv.hdel) }
}
