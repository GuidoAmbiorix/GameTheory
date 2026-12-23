<script setup lang="ts">
import type { ChapterRow } from '@/db/database'
import type { Concept } from '@/content/schema'
import DiagramView from '@/modules/shared/components/DiagramView.vue'

// Texto corrido del capítulo, tal como se imprime en el papel. El lector lo reparte en páginas con columnas CSS.
defineProps<{ chapter: ChapterRow; label: string; terms: Concept[]; missions: Set<number> }>()
defineEmits<{ (e: 'mission', idea: number, done: boolean): void }>()
</script>

<template>
  <div class="pages">
    <header class="opening">
      <p class="kicker">{{ label }}</p>
      <h1>{{ chapter.title }}</h1>
      <p class="lede">{{ chapter.lede }}</p>
    </header>

    <aside class="central">
      <span class="smallcaps">La idea central</span>
      <p class="central-text">{{ chapter.centralIdea }}</p>
      <p v-if="chapter.centralNote" class="central-note">{{ chapter.centralNote }}</p>
    </aside>

    <section v-if="chapter.immersion" class="scene">
      <h2>Imagina</h2>
      <RouterLink :to="`/a-oscuras/${chapter.bookSlug}/${chapter.number}`" class="dark-door">Apagar la luz</RouterLink>
    </section>
    <section v-else-if="chapter.applied?.scene" class="scene">
      <h2>Imagina</h2>
      <p v-for="(p, i) in chapter.applied.scene" :key="i">{{ p }}</p>
    </section>

    <template v-if="chapter.applied">
      <section>
        <h2>Qué está pasando</h2>
        <div v-for="w in chapter.applied.why" :key="w.title" class="item"><h4>{{ w.title }}</h4><p>{{ w.text }}</p></div>
      </section>
      <section>
        <h2>Hazlo tuyo</h2>
        <ol class="steps"><li v-for="(s, i) in chapter.applied.steps" :key="i">{{ s }}</li></ol>
      </section>
      <section>
        <h2>Dilo así</h2>
        <div v-for="s in chapter.applied.say" :key="s.title" class="rule"><span class="smallcaps">{{ s.title }}</span><p class="rule-text">«{{ s.text }}»</p></div>
      </section>
      <p class="avoid"><b>No copies esto.</b> {{ chapter.applied.avoid }}</p>
    </template>

    <section v-if="chapter.simple.length">
      <h2>En palabras simples</h2>
      <p v-for="(p, i) in chapter.simple" :key="i">{{ p }}</p>
    </section>

    <section v-if="chapter.rules.length">
      <h2>Las reglas del juego</h2>
      <div v-for="r in chapter.rules" :key="r.label + r.text" class="rule">
        <span class="smallcaps">{{ r.label }}</span>
        <p class="rule-text">{{ r.text }}</p>
        <p v-if="r.note" class="note">{{ r.note }}</p>
      </div>
    </section>

    <section>
      <h2>{{ chapter.applied ? 'Reto de la semana' : 'Las ideas, una por una' }}</h2>
      <article v-for="(idea, i) in chapter.ideas" :key="i" class="idea">
        <h3><span v-if="!chapter.applied" class="num">{{ i + 1 }}.</span> {{ idea.title }}</h3>
        <DiagramView v-if="idea.diagram" :diagram="idea.diagram" class="figure" :class="{ 'keep': idea.diagram.type !== 'table' }" />
        <p>{{ idea.simple }}</p>
        <p class="lesson"><b>Lección.</b> {{ idea.lesson }}</p>
        <div class="mission" :class="{ done: missions.has(i) }">
          <span class="smallcaps">Acción: en tu vida</span>
          <p>{{ idea.life }}</p>
          <button type="button" class="mission-btn" :aria-pressed="missions.has(i)" @click="$emit('mission', i, !missions.has(i))">
            {{ missions.has(i) ? '✓ Hecha' : 'La apliqué · +120 XP' }}
          </button>
        </div>
        <p v-if="idea.crossRef" class="note">{{ idea.crossRef }}</p>
      </article>
    </section>

    <section v-if="chapter.case">
      <h2>Caso: {{ chapter.case.title }}</h2>
      <p>{{ chapter.case.setup }}</p>
      <DiagramView v-if="chapter.case.diagram" :diagram="chapter.case.diagram" class="figure" :class="{ 'keep': chapter.case.diagram.type !== 'table' }" />
      <ol v-if="chapter.case.steps.length" class="steps">
        <li v-for="(s, i) in chapter.case.steps" :key="i">{{ s }}</li>
      </ol>
      <p class="lesson"><b>Solución.</b> {{ chapter.case.solution }}</p>
      <p v-if="chapter.case.life" class="note"><b>En tu vida:</b> {{ chapter.case.life }}</p>
    </section>

    <section v-if="chapter.leaderChecks.length">
      <h2>Cómo aplicarlo como líder</h2>
      <div v-for="c in chapter.leaderChecks" :key="c.title" class="item">
        <h4>{{ c.title }}</h4>
        <p>{{ c.text }}</p>
      </div>
    </section>

    <section v-if="chapter.morals.length">
      <h2>Las lecciones, en una frase</h2>
      <div v-for="m in chapter.morals" :key="m.title" class="item">
        <h4>{{ m.title }}</h4>
        <p>{{ m.text }}</p>
      </div>
    </section>

    <section v-if="terms.length">
      <h2>Palabras clave</h2>
      <p v-for="t in terms" :key="t.slug" class="term">
        <RouterLink :to="`/concepto/${t.slug}`"><b>{{ t.term }}</b></RouterLink><i v-if="t.english"> ({{ t.english }})</i>. {{ t.definition }}
      </p>
    </section>

    <footer class="ending">
      <span aria-hidden="true">❦</span>
      <p class="smallcaps">Fin del capítulo</p>
      <slot name="end" />
    </footer>
  </div>
</template>

<style scoped>
.pages {
  font-family: Literata, Georgia, serif;
  line-height: 1.62;
  hyphens: auto;
  -webkit-hyphens: auto;
  text-align: justify;
  orphans: 2;
  widows: 2;
}
p { margin: 0 0 0.75em; }
section p + p { text-indent: 1.4em; margin-top: -0.75em; }
h1, h2, h3, h4 { font-family: Literata, Georgia, serif; text-align: left; break-after: avoid; hyphens: manual; }
h1 { font-family: 'Bodoni Moda', Literata, serif; font-size: 1.95em; line-height: 1.12; font-weight: 600; font-variation-settings: 'opsz' 6; margin: 0.2em 0 0.6em; letter-spacing: -0.01em; }
h2 { font-size: 1.22em; font-weight: 700; margin: 1.4em 0 0.6em; padding-bottom: 0.25em; border-bottom: 1px solid rgb(var(--gt-line)); }
h3 { font-size: 1.06em; font-weight: 700; margin: 1.2em 0 0.45em; }
h4 { font-size: 1em; font-weight: 700; margin: 0 0 0.2em; }
.num { color: rgb(var(--gt-teal)); }
.kicker { font-family: 'Instrument Sans', sans-serif; font-size: 0.8em; color: rgb(var(--gt-muted)); text-align: left; margin: 0; }
.lede { font-style: italic; color: rgb(var(--gt-muted)); font-size: 1.04em; text-align: left; }
.smallcaps { display: block; font-family: 'Instrument Sans', sans-serif; font-size: 0.8em; color: rgb(var(--gt-teal)); margin-bottom: 0.3em; text-indent: 0; }
.central { break-inside: avoid; border-top: 2px solid rgb(var(--gt-ink)); border-bottom: 2px solid rgb(var(--gt-ink)); padding: 0.8em 0; margin: 1em 0 1.2em; }
.central-text { font-size: 1.12em; font-weight: 600; line-height: 1.4; text-align: left; margin: 0; }
.central-note { font-size: 0.9em; color: rgb(var(--gt-muted)); margin: 0.5em 0 0; text-align: left; }
.rule { break-inside: avoid; border-left: 3px solid rgb(var(--gt-teal)); padding-left: 0.8em; margin: 0 0 1em; }
.rule-text { font-weight: 600; text-align: left; margin: 0; text-indent: 0 !important; }
.note { font-size: 0.88em; color: rgb(var(--gt-muted)); text-indent: 0 !important; margin-top: 0 !important; }
.lesson { background: rgb(var(--gt-teal-soft)); border-radius: 6px; padding: 0.55em 0.75em; text-indent: 0 !important; margin-top: 0 !important; break-inside: avoid; }
.scene p { text-align: left; text-indent: 0 !important; margin: 0 0 0.75em !important; font-size: 1.06em; }
.dark-door { display: block; break-inside: avoid; text-align: center; background: #070404; color: #ecd9bd; font-family: 'Instrument Sans', sans-serif; font-weight: 700; font-size: 0.95em; padding: 2.6em 1em; border-radius: 8px; box-shadow: inset 0 0 40px rgb(142 43 38 / 0.55); margin: 1em 0; }
.dark-door:hover { box-shadow: inset 0 0 55px rgb(190 60 48 / 0.7); }
.avoid { break-inside: avoid; border-left: 3px solid rgb(var(--gt-red)); padding-left: 0.8em; text-align: left; margin: 1em 0; }
.idea p { text-indent: 0 !important; margin-top: 0 !important; }
.figure { margin: 0.4em 0 0.9em; font-family: 'Instrument Sans', system-ui, sans-serif; text-align: left; hyphens: manual; }
.figure.keep { break-inside: avoid; }
.mission { break-inside: avoid; border: 1.5px dashed rgb(var(--gt-teal) / 0.7); border-radius: 8px; padding: 0.7em 0.85em; margin: 0 0 1em; text-align: left; }
.mission.done { border-style: solid; background: rgb(var(--gt-teal-soft)); }
.mission p { margin-bottom: 0.55em; }
.mission-btn { font-family: 'Instrument Sans', sans-serif; font-size: 0.82em; font-weight: 700; letter-spacing: 0.04em; padding: 0.45em 0.9em; border-radius: 6px; border: 1.5px solid rgb(var(--gt-teal)); color: rgb(var(--gt-teal)); background: transparent; cursor: pointer; }
.mission.done .mission-btn { background: rgb(var(--gt-teal)); color: rgb(var(--gt-surface)); }
.steps { list-style: decimal; padding-left: 1.5em; margin: 0 0 0.8em; }
.steps li { margin-bottom: 0.3em; }
.item { break-inside: avoid; margin-bottom: 0.8em; }
.item p { text-indent: 0 !important; margin-top: 0 !important; }
.term { text-indent: 0 !important; margin-top: 0 !important; text-align: left; }
.term a { color: rgb(var(--gt-teal)); text-decoration: underline; text-underline-offset: 2px; }
.ending { break-inside: avoid; text-align: center; margin-top: 2em; padding-bottom: 0.5em; }
.ending > span { font-size: 1.6em; color: rgb(var(--gt-muted)); }
.ending .smallcaps { color: rgb(var(--gt-muted)); margin: 0.3em 0 1em; }
</style>
