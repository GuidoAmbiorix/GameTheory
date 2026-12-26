import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { db } from '@/db/database'
import { addDays } from '@/modules/shared/day'
import { earned, studyDays, weekOf } from '@/modules/members/team'
import type { TeamView } from '@/modules/members/types'
import { useCharacterStore } from './character'
import { useMemberStore } from './member'

/** Misión semanal de la mesa. Manda cuántos días estudiaste y trae los de los demás. */
export const useTeamStore = defineStore('team', () => {
  const view = ref<TeamView | null>(null)
  const error = ref('')
  const character = useCharacterStore()
  const member = useMemberStore()
  let sent = ''

  async function send(week: string, days: number, promise?: number): Promise<boolean> {
    try {
      const res = await fetch('/api/equipo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ week, days, promise }) })
      const data = (await res.json().catch(() => null)) as (TeamView & { error?: string }) | null
      if (!res.ok || !data) throw new Error(data?.error ?? 'El servidor no respondió.')
      view.value = data
      error.value = ''
      await reward(data)
      return true
    } catch (e) {
      error.value = e instanceof TypeError ? 'Sin conexión: la misión se actualiza cuando vuelvas a tener red.' : e instanceof Error ? e.message : String(e)
      return false
    }
  }
  /** Una sola vez por semana ganada: el id lleva la semana. */
  async function reward(data: TeamView) {
    const seat = member.me?.seat
    if (!seat) return
    for (const w of data.weeks) {
      const id = `mesa:semana:${w.week}`
      if (!earned(w.rows, seat) || (await db.gameRecords.get(id))) continue
      await db.gameRecords.put({ id, game: 'mesa', kind: 'match', ref: w.week, result: 'win', difficulty: 4, at: new Date().toISOString() })
    }
  }

  async function refresh(force = false) {
    const week = weekOf(new Date())
    const last = addDays(week, -7)
    const [now, before] = [week, last].map((w) => studyDays(character.character.dates, w))
    const print = `${week}:${now}:${before}`
    if (!member.me || (!force && print === sent)) return
    // La semana pasada también: lo del domingo por la noche pudo quedarse sin subir.
    if ((await send(last, before)) && (await send(week, now))) sent = print
  }
  const promise = (days: number) => {
    const week = weekOf(new Date())
    return send(week, studyDays(character.character.dates, week), days)
  }

  let started = false
  function start() {
    if (started) return
    started = true
    watch(() => character.character.dates, () => void refresh())
  }
  return { view, error, start, refresh, promise }
})
