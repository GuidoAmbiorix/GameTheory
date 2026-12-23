<script setup lang="ts">
import type { Diagram } from '@/content/schema'
import { chipBg } from '../colors'
import AnatomyFigure from './AnatomyFigure.vue'

defineProps<{ diagram: Diagram }>()
const outcomeClass = { win: 'bg-teal-soft', lose: 'bg-red-soft', risk: 'bg-gold-soft' }
</script>

<template>
  <figure class="m-0 flex flex-col gap-2">
    <figcaption v-if="diagram.caption" class="eyebrow">{{ diagram.caption }}</figcaption>

    <!-- Matriz de pagos -->
    <div v-if="diagram.type === 'matrix'" class="overflow-x-auto">
      <table class="border-separate border-spacing-1 text-[13.5px] sm:border-spacing-1.5 sm:text-[14.5px]">
        <thead>
          <tr>
            <th></th>
            <th v-for="c in diagram.cols" :key="c" class="px-1 text-center font-extrabold align-bottom sm:px-2">{{ c }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(r, i) in diagram.rows" :key="r">
            <th class="pr-1 text-left font-extrabold sm:pr-2">{{ r }}</th>
            <td
              v-for="(cell, j) in diagram.cells[i]"
              :key="j"
              class="min-w-[64px] rounded-lg border-[1.5px] p-2 tabular-nums sm:min-w-[120px] sm:p-2.5"
              :class="cell.mark === 'best' ? 'border-teal bg-teal-soft' : cell.mark === 'trap' ? 'border-red bg-red-soft' : 'border-line bg-bg'"
            >
              {{ cell.text }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Árbol -->
    <div v-else-if="diagram.type === 'tree'" class="flex flex-col gap-2.5 text-[14.5px]">
      <span class="self-start rounded-lg bg-teal px-3.5 py-2 font-extrabold text-bg">{{ diagram.root }}</span>
      <div class="grid gap-2.5 border-l-[3px] border-line pl-3.5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))]">
        <div v-for="(b, i) in diagram.branches" :key="i" class="flex flex-col gap-1.5 rounded-lg border-[1.5px] border-line bg-bg p-2.5">
          <span class="font-extrabold">{{ b.who }}</span>
          <span v-if="b.detail">{{ b.detail }}</span>
          <span class="rounded-md px-2.5 py-1.5 text-[14px]" :class="outcomeClass[b.result]">{{ b.outcome }}</span>
        </div>
      </div>
    </div>

    <!-- Barras -->
    <div v-else-if="diagram.type === 'bars'" class="flex flex-col gap-2 text-[14.5px]">
      <div v-for="(b, i) in diagram.bars" :key="i" class="grid items-center gap-2.5 [grid-template-columns:minmax(110px,220px)_1fr_auto] max-sm:[grid-template-columns:1fr_auto]">
        <span>{{ b.label }}</span>
        <span class="h-3.5 overflow-hidden rounded border border-line bg-bg max-sm:order-3 max-sm:col-span-2">
          <span class="block h-full rounded" :class="chipBg[b.color ?? 'violet']" :style="{ width: b.pct + '%' }"></span>
        </span>
        <span class="text-right font-mono">{{ b.value }}</span>
      </div>
    </div>

    <!-- Tabla -->
    <div v-else-if="diagram.type === 'table'" class="overflow-x-auto rounded-xl border border-line bg-surface">
      <table class="w-full border-collapse text-[14px] sm:text-[15px]">
        <thead>
          <tr>
            <th v-for="h in diagram.headers" :key="h" class="border-b border-line bg-bg px-2.5 py-2 text-left font-mono sm:px-3.5 sm:py-2.5 text-[12px] font-semibold  tracking-wide text-muted">{{ h }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in diagram.rows" :key="i" class="border-b border-line last:border-0">
            <td v-for="(c, j) in row" :key="j" class="px-2.5 py-2 align-top sm:px-3.5 sm:py-2.5">{{ c }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <AnatomyFigure v-else-if="diagram.type === 'anatomy'" :view="diagram.view" :labels="diagram.labels" />

    <p v-if="diagram.note" class="text-[14px] text-muted">{{ diagram.note }}</p>
  </figure>
</template>
