import { Redis } from '@upstash/redis'
import { createApi } from './http.js'
import { redisKv } from './redis.js'

declare const process: { env: Record<string, string | undefined> }

let api: ReturnType<typeof createApi> | undefined
const redis = () =>
  new Redis({
    url: process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL ?? '',
    token: process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN ?? '',
  })
export const mesaApi = () => (api ??= createApi(redisKv(redis()), process.env.ADMIN_CODE_HASH?.trim()))
