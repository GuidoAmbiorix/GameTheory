<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import SealMark from '@/modules/shared/components/SealMark.vue'
import { SEAT_COUNT, type AdminAction, type AdminResult, type AdminSeat, type AdminView } from '../types'
import SeatRing from '../components/SeatRing.vue'
import { useMemberStore } from '@/stores/member'

const router = useRouter()
const member = useMemberStore()

const view = ref<AdminView | null>(null)
const ready = ref(false)
const error = ref('')
const busy = ref(false)
const code = ref('')

const picked = ref(1)
const name = ref('')
const returning = ref('')
const confirm = ref<'vacate' | 'newKey' | null>(null)
const fresh = ref<{ name: string; key: string } | null>(null)
const copied = ref(false)

const seat = computed<AdminSeat | undefined>(() => view.value?.seats.find((s) => s.seat === picked.value))
const others = computed(() => Array.from({ length: SEAT_COUNT }, (_, i) => i + 1).filter((n) => n !== picked.value))
const nameAt = (n: number) => view.value?.seats.find((s) => s.seat === n)?.name
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString('es-DO', { dateStyle: 'medium', timeStyle: 'short' }) : 'todavía no ha entrado')

async function call(action?: AdminAction): Promise<AdminResult | null> {
  busy.value = true
  error.value = ''
  try {
    const res = await fetch('/api/admin', action && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(action) })
    const data = (await res.json().catch(() => null)) as (AdminResult & { error?: string }) | null
    if (res.status === 401) view.value = null
    if (!res.ok || !data) {
      if (action) error.value = data?.error ?? 'El servidor no respondió.'
      return null
    }
    if (data.seats) view.value = { seats: data.seats, departed: data.departed }
    return data
  } catch {
    error.value = 'No hay conexión con el servidor.'
    return null
  } finally {
    busy.value = false
  }
}

function pick(n: number) {
  picked.value = n
  name.value = nameAt(n) ?? ''
  returning.value = ''
  confirm.value = null
  error.value = ''
}

onMounted(async () => {
  await call()
  ready.value = true
  pick(1)
})

async function login() {
  if (await call({ action: 'login', code: code.value })) pick(picked.value)
  code.value = ''
}
async function logout() {
  await call({ action: 'logout' })
  view.value = null
  fresh.value = null
}
function show(r: AdminResult | null, who: string) {
  if (!r?.key) return
  copied.value = false
  fresh.value = { name: who, key: r.key }
}
async function assign() {
  const who = name.value.trim()
  show(await call({ action: 'assign', seat: picked.value, name: who, ...(returning.value ? { returning: returning.value } : {}) }), who)
}
function pickReturning() {
  const d = view.value?.departed.find((x) => x.id === returning.value)
  if (d) name.value = d.name
}
async function move(e: Event) {
  const to = Number((e.target as HTMLSelectElement).value)
  if (to && (await call({ action: 'move', seat: picked.value, to }))) pick(to)
}
async function confirmed() {
  const s = seat.value
  if (!s || !confirm.value) return
  const r = await call({ action: confirm.value, seat: s.seat })
  confirm.value = null
  if (r?.key) show(r, s.name)
  else if (r) pick(s.seat)
}
/** Entra en este dispositivo con la clave recién creada. */
async function sitHere() {
  if (!fresh.value) return
  const err = await member.enter(fresh.value.key)
  if (err) error.value = err
  else router.push('/mesa')
}
async function copy() {
  if (!fresh.value) return
  try {
    await navigator.clipboard.writeText(fresh.value.key)
    copied.value = true
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <main class="min-h-screen px-4 py-8 sm:px-6">
    <div v-if="!ready" class="grid min-h-[70vh] place-items-center text-muted">Abriendo…</div>

    <form v-else-if="!view" class="mx-auto flex min-h-[80vh] max-w-[360px] flex-col items-center justify-center gap-5 text-center" @submit.prevent="login">
      <SealMark :size="96" class="text-teal" />
      <h1 class="text-[34px]">Administrar la mesa</h1>
      <label for="codigo" class="text-[15px] text-muted">Código de administrador</label>
      <input id="codigo" v-model="code" type="password" class="field !py-3 text-center text-[19px]" autocomplete="current-password" />
      <p v-if="error" class="text-[15px] text-red" role="alert">{{ error }}</p>
      <button class="btn-primary w-full justify-center !py-3" :disabled="busy || !code">Abrir el panel</button>
      <RouterLink to="/" class="text-[15px] text-muted underline underline-offset-4 hover:text-ink">Volver a la entrada</RouterLink>
    </form>

    <div v-else class="mx-auto flex max-w-[1000px] flex-col gap-7">
      <header class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="text-[clamp(30px,5vw,42px)]">La mesa</h1>
          <p class="text-muted">{{ view.seats.length === SEAT_COUNT ? 'La mesa está completa.' : `${view.seats.length} de ${SEAT_COUNT} sillas ocupadas.` }}</p>
        </div>
        <div class="flex gap-2">
          <RouterLink :to="member.me ? '/mesa' : '/'" class="btn-ghost">{{ member.me ? 'Volver a la mesa' : 'Entrar con mi clave' }}</RouterLink>
          <button class="btn-ghost" @click="logout">Cerrar el panel</button>
        </div>
      </header>

      <section v-if="fresh" class="panel-hl flex flex-col gap-3 p-5" role="status">
        <h2 class="text-xl">Clave de {{ fresh.name }}</h2>
        <code class="select-all break-all text-[clamp(20px,5vw,28px)] font-semibold text-teal">{{ fresh.key }}</code>
        <p class="text-[15px]">Cópiala ahora y dásela en persona o por un mensaje privado. No se puede volver a ver.</p>
        <div class="flex flex-wrap gap-2">
          <button class="btn-primary" @click="copy">{{ copied ? 'Copiada' : 'Copiar clave' }}</button>
          <button class="btn-ghost" @click="sitHere">Soy yo: sentarme aquí</button>
          <button class="btn-ghost" @click="fresh = null">Ya la guardé</button>
        </div>
      </section>

      <div class="grid items-start gap-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <SeatRing :seats="view.seats" :picked="picked" :mine="member.me?.seat" @pick="pick" />

        <section class="card flex flex-col gap-4 !p-5">
          <h2 class="text-2xl">Silla {{ picked }}<span v-if="picked === 1" class="text-muted">, cabecera</span></h2>
          <p v-if="error" class="text-red" role="alert">{{ error }}</p>

          <form v-if="!seat" class="flex flex-col gap-3" @submit.prevent="assign">
            <p class="text-muted">Está vacía. Escribe quién se sentará aquí; si eres tú, pon tu nombre.</p>
            <label v-if="view.departed.length" class="flex flex-col gap-1 text-[15px]">
              ¿Vuelve alguien que ya estuvo?
              <select v-model="returning" class="field" @change="pickReturning">
                <option value="">No, es una persona nueva</option>
                <option v-for="d in view.departed" :key="d.id" :value="d.id">{{ d.name }}, con su progreso</option>
              </select>
            </label>
            <label class="flex flex-col gap-1 text-[15px]">Nombre<input v-model="name" class="field" maxlength="40" autocomplete="off" /></label>
            <button class="btn-primary self-start" :disabled="busy || !name.trim()">Asignar silla y crear clave</button>
          </form>

          <template v-else>
            <form class="flex items-end gap-2" @submit.prevent="call({ action: 'rename', seat: picked, name })">
              <label class="flex min-w-0 flex-1 flex-col gap-1 text-[15px]">Nombre<input v-model="name" class="field" maxlength="40" autocomplete="off" /></label>
              <button class="btn-ghost" :disabled="busy || !name.trim() || name.trim() === seat.name">Guardar</button>
            </form>
            <p class="text-[15px] text-muted">Última visita: {{ when(seat.lastSeen) }}.<b v-if="seat.status === 'suspended'" class="text-red"> Acceso suspendido.</b></p>
            <label class="flex flex-col gap-1 text-[15px]">
              Cambiar de silla
              <select class="field" :value="''" :disabled="busy" @change="move">
                <option value="">Elige una silla</option>
                <option v-for="n in others" :key="n" :value="n">{{ n }}: {{ nameAt(n) ? `intercambiar con ${nameAt(n)}` : 'vacía' }}</option>
              </select>
            </label>
            <div v-if="!confirm" class="flex flex-wrap gap-2">
              <button class="btn-ghost" :disabled="busy" @click="call({ action: seat.status === 'active' ? 'suspend' : 'resume', seat: picked })">{{ seat.status === 'active' ? 'Suspender acceso' : 'Devolver acceso' }}</button>
              <button class="btn-ghost" :disabled="busy" @click="confirm = 'newKey'">Crear clave nueva</button>
              <button class="btn-ghost !text-red" :disabled="busy" @click="confirm = 'vacate'">Vaciar silla</button>
            </div>
            <div v-else class="soft-box flex flex-col gap-3 bg-red-soft">
              <p v-if="confirm === 'vacate'">{{ seat.name }} perderá el acceso ahora mismo. Su progreso se guarda 30 días por si vuelve.</p>
              <p v-else>La clave actual de {{ seat.name }} dejará de servir en todos sus dispositivos.</p>
              <div class="flex gap-2">
                <button class="btn-red" :disabled="busy" @click="confirmed">{{ confirm === 'vacate' ? 'Vaciar silla' : 'Crear clave nueva' }}</button>
                <button class="btn-ghost" @click="confirm = null">Cancelar</button>
              </div>
            </div>
          </template>
        </section>
      </div>
    </div>
  </main>
</template>
