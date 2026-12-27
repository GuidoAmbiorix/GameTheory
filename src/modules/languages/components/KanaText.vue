<script setup lang="ts">
import type { Phrase } from '../course'
import { rubies, tokens } from '../comic'

// La pronunciación sale encima solo donde hace falta: help decide palabra por palabra.
defineProps<{ text: string; sounds: Map<string, string>; words: Phrase[]; known: Set<string>; help: (word: string) => boolean }>()
</script>

<template>
  <template v-for="(x, i) in tokens(text)" :key="i">
    <span v-if="x.word" :class="{ 'whitespace-nowrap': x.t.length < 8 }"><ruby v-for="(k, j) in rubies(x.t, sounds, words)" :key="j">{{ k.t }}<rt v-if="help(x.t) && !known.has(k.t)" class="text-[13px] font-normal text-[#a3271d]">{{ k.r }}</rt></ruby></span>
    <template v-else>{{ x.t }}</template>
  </template>
</template>
