<script setup lang="ts">
import { furigana, isName, pieces, type Help, type Novel } from '../novel'

// Japonés con la pronunciación encima, solo en las letras que aún no dominas.
defineProps<{ text: string; novel: Novel; sounds: Map<string, string>; help: Help }>()
</script>

<template>
  <span lang="ja"><template v-for="(p, i) in pieces(text)" :key="i">{{ i ? ' ' : '' }}<span class="whitespace-nowrap" :class="{ 'text-[#ffd48a]': help.words.has(p.word) && !isName(novel.words.get(p.word)) }">{{ p.before }}<ruby v-for="(k, j) in furigana(novel, p.word, sounds, help.letters, help.words)" :key="j">{{ k.t }}<rt v-if="k.r" class="select-none text-[12px] font-normal tracking-normal text-[#a9b7c9]">{{ k.r }}</rt></ruby>{{ p.after }}</span></template></span>
</template>
