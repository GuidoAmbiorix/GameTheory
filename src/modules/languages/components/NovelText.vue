<script setup lang="ts">
import { furigana, isName, pieces, type Help, type Novel } from '../novel'

// Japonés con la pronunciación encima, solo en las letras que aún no dominas.
// `quiz`: en una pregunta sin contestar, la palabra sola entre 「」 es lo que se pregunta y va sin lectura.
defineProps<{ text: string; novel: Novel; sounds: Map<string, string>; help: Help; tight?: boolean; quiz?: boolean }>()
</script>

<template>
  <span lang="ja"><template v-for="(p, i) in pieces(text)" :key="i">{{ i && !tight ? ' ' : '' }}<span :class="{ 'whitespace-nowrap': p.word.length < 9 }" :style="{ color: help.words.has(p.word) && !isName(novel.words.get(p.word)) ? '#ffd48a' : undefined }">{{ p.before }}<ruby v-for="(k, j) in furigana(novel, p.word, sounds, help.letters, help.words)" :key="j">{{ k.t }}<rt v-if="k.r && !(quiz && p.before === '「' && p.after.startsWith('」'))" class="select-none text-[12px] font-normal tracking-normal text-[#a9b7c9]">{{ k.r }}</rt></ruby>{{ p.after }}</span></template></span>
</template>
