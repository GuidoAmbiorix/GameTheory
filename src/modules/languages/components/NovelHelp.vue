<script setup lang="ts">
import { computed, ref } from 'vue'
import { IconVolume } from '@tabler/icons-vue'
import type { Course } from '../course'
import { HAN, learnedLetters, learnedWords, pieces, romanOf, seenIn, WORD_TIMES, type Marks, type Novel, type NovelChapter } from '../novel'
import { canSay, speak } from '../speak'

// Tu diccionario: las palabras que ya pasaron, las tablas de letras y todos los kanji del libro.
const props = defineProps<{ course: Course; novel: Novel; read: NovelChapter[]; marks: Marks; letters: Set<string>; tab?: Tab }>()
const emit = defineEmits<{ (e: 'mark', word: string, known: boolean): void }>()
type Tab = 'palabras' | 'hiragana' | 'katakana' | 'kanji'
const TABS: Tab[] = ['palabras', 'hiragana', 'katakana', 'kanji']
const tab = ref<Tab>(props.tab ?? 'palabras')
const query = ref('')
const sounds = computed(() => new Map(props.course.letters.flatMap((d) => d.items.map((x) => [x.t, x.r] as [string, string]))))
const seen = computed(() => seenIn(props.novel, props.read))
const known = computed(() => learnedWords(seen.value, props.marks))
const lit = computed(() => learnedLetters(seen.value, props.letters))
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

/** La primera frase de la historia donde salió cada palabra. */
const first = computed(() => {
  const m = new Map<string, { who: string; t: string; es: string }>()
  for (const c of props.read) for (const b of c.blocks) if (b.kind === 'line' || b.kind === 'spell') for (const p of pieces(b.t)) if (p.word && !m.has(p.word)) m.set(p.word, b)
  return m
})
const words = computed(() => {
  const q = plain(query.value)
  return [...seen.value.words.keys()]
    .map((t) => props.novel.words.get(t)!)
    .map((w) => ({ ...w, roman: romanOf(props.novel, w.t, sounds.value), times: seen.value.words.get(w.t)!.times, ok: known.value.has(w.t), from: first.value.get(w.t) }))
    .filter((w) => !q || w.t.includes(query.value.trim()) || (w.r ?? '').includes(query.value.trim()) || w.roman.startsWith(q) || plain(w.es).includes(q))
    .reverse()
})
const sets = computed(() => props.course.letters.filter((d) => d.title.toLowerCase().startsWith(tab.value)))
const kanji = computed(() => {
  const mine = new Set([...seen.value.words.keys()].join(''))
  const q = plain(query.value)
  return (props.course.novel?.kanji ?? []).filter((k) => !q || query.value.includes(k.t) || plain(k.es).includes(q)).map((k) => ({ ...k, seen: mine.has(k.t), in: [...props.novel.words.values()].filter((w) => w.t.includes(k.t)) }))
})
const say = (t: string, who = 'Yuki') => speak(t, props.course.voice, undefined, who)
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap gap-2" role="tablist" aria-label="Qué consultar">
      <button v-for="t in TABS" :key="t" type="button" role="tab" :aria-selected="tab === t" class="min-h-11 rounded-full border px-4 capitalize" :class="tab === t ? 'border-teal bg-teal font-semibold text-bg' : 'border-line'" @click="tab = t; query = ''">{{ t }}</button>
    </div>

    <template v-if="tab === 'palabras'">
      <label class="flex flex-col gap-1"><span class="text-[15px] text-muted">Busca en japonés, en español o por cómo suena</span><input v-model="query" type="search" class="field" autocomplete="off" placeholder="gracias, arigatou, ありがとう" /></label>
      <p class="text-[15px] text-muted">{{ seen.words.size }} palabras han pasado por tu historia y {{ [...known].filter((w) => seen.words.has(w)).length }} ya son tuyas.</p>
      <ul class="flex flex-col">
        <li v-for="w in words" :key="w.t" class="flex items-start gap-3 border-t border-line py-3">
          <button v-if="canSay(w.t, course.voice)" type="button" class="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line hover:text-teal" :aria-label="`Oír ${w.t}`" @click="say(w.t)"><IconVolume :size="18" /></button>
          <span class="flex min-w-0 flex-1 flex-col">
            <span><b lang="ja" class="text-xl">{{ w.t }}</b> <span class="text-muted">{{ w.roman }}</span></span>
            <span>{{ w.es }}</span>
            <span v-if="w.from" class="text-[15px] text-muted"><span lang="ja">{{ w.from.t }}</span> {{ w.from.es }}</span>
          </span>
          <button type="button" class="min-h-11 shrink-0 text-right text-[14.5px] underline underline-offset-4" :class="w.ok ? 'text-teal' : 'text-muted'" @click="emit('mark', w.t, !w.ok)">{{ w.ok ? 'Se me olvidó' : 'Ya me la sé' }}<span class="block text-[13px] no-underline">{{ w.ok ? 'es tuya' : `${Math.min(w.times, WORD_TIMES)} de ${WORD_TIMES} veces` }}</span></button>
        </li>
      </ul>
      <p v-if="!words.length" class="text-muted">{{ query ? 'Esa palabra no ha salido todavía.' : 'Se llenará con las palabras que vayas leyendo.' }}</p>
    </template>

    <template v-else-if="tab === 'kanji'">
      <p class="text-[15px] text-muted">Todos los de los capítulos publicados. Los encendidos ya salieron en lo que has leído.</p>
      <label class="flex flex-col gap-1"><span class="text-[15px] text-muted">Busca un kanji o su significado</span><input v-model="query" type="search" class="field" autocomplete="off" /></label>
      <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <li v-for="k in kanji" :key="k.t" class="flex flex-col rounded border p-3" :class="k.seen ? 'border-teal' : 'border-line'">
          <span lang="ja" class="text-4xl" :class="{ 'text-teal': k.seen }">{{ k.t }}</span><b>{{ k.es }}</b>
          <span v-for="w in k.in.slice(0, 4)" :key="w.t" class="text-[15px] text-muted"><span lang="ja">{{ w.t }} {{ w.r }}</span>, {{ romanOf(novel, w.t, sounds) }}</span>
          <span class="text-[14px] text-muted">Novela {{ k.novel }}</span>
        </li>
      </ul>
    </template>

    <template v-else>
      <p class="text-[15px] text-muted">Toca una letra para oírla. Las encendidas ya las lees sin ayuda.</p>
      <section v-for="d in sets" :key="d.title" class="flex flex-col gap-2">
        <h3 class="text-lg">{{ d.title }}</h3>
        <ul class="grid gap-1.5" :class="d.title.includes('pareja') ? 'grid-cols-3' : 'grid-cols-5'">
          <li v-for="x in d.items" :key="x.t" :class="{ 'col-start-3': 'ゆユ'.includes(x.t), 'col-start-5': 'よヨ'.includes(x.t) || 'をヲ'.includes(x.t) }"><button type="button" class="flex w-full flex-col items-center rounded border py-2" :class="lit.has(x.t) ? 'border-teal text-teal' : 'border-line'" :title="x.hint" @click="say(x.t)"><span lang="ja" class="text-2xl">{{ x.t }}</span><span class="text-[14px] text-muted">{{ x.r }}</span></button></li>
        </ul>
      </section>
    </template>
  </div>
</template>
