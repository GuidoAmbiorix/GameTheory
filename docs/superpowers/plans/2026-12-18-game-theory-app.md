# Game Theory App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Vue 3 app "Game Theory" with chapter-by-chapter Spanish summaries of 12 books organized as a 5-level specialization, solved exercises, linked glossary, progress, notes and bookmarks stored in IndexedDB (Dexie).

**Architecture:** Content lives as validated JSON (`src/content`), seeded into Dexie on startup by book version; user data (progress, notes, bookmarks) lives only in Dexie and can be exported/imported. UI follows ADRAU Client's module pattern (`src/modules/<module>/{routes.ts,views,components}`), rendering chapters from typed blocks with reusable components.

**Tech Stack:** Vue 3.5, Vite 5, TypeScript 5.6, vue-router 4, Pinia 2, Tailwind 3, PrimeVue 4 (Lara preset), @vueuse/core, Dexie 4, Vitest + fake-indexeddb + @vue/test-utils.

Spec: `docs/superpowers/specs/2026-12-18-game-theory-app-design.md`.

## Global Constraints

- App name: **Game Theory**. UI language: Spanish.
- Project root: `C:\Users\gamparo\Projects\GameTheory`. Alias `@` → `src`.
- Delivery: Vue project only (`npm run dev`); no single-file build.
- DB: IndexedDB via Dexie; seeding never modifies `progress`, `notes`, `bookmarks`.
- No server, no TanStack Query, no SignalR, no OIDC, no axios.
- Exercises are shown with solutions; no quizzes or scoring.
- Content: faithful to books, own words, max one direct quote (<15 words) per chapter, reconstructed data labeled.
- *Games of Strategy* flagged `sourceNote: "Basado en el temario oficial del libro, no en su texto completo."`.
- Each phase ends with `npm run test`, `npm run type-check`, `npm run build-only` green and a browser check.

## File Structure

```
package.json · vite.config.ts · vitest.config.ts · tsconfig*.json · tailwind.config.js · postcss.config.js · index.html · env.d.ts
src/main.ts                      app bootstrap (Pinia, router, PrimeVue, DB init)
src/App.vue                      shell: DB status gate + RouterView
src/assets/main.css              Tailwind + design tokens (light/dark)
src/content/schema.ts            content types + validateBook/validateConcepts/validateCurriculum
src/content/curriculum.json      levels, intro, capstone, book order
src/content/concepts.json        glossary
src/content/books/<slug>.json    one per book
src/content/index.ts             eager import of all JSON (import.meta.glob)
src/db/database.ts               Dexie class + table types
src/db/seed.ts                   seedContent(db, bundle) by version
src/db/backup.ts                 exportUserData / importUserData
src/stores/layout.ts             dark mode
src/stores/progress.ts           read status helpers (liveQuery)
src/router/index.ts              collects module routes (hash history)
src/modules/shared/components/   blocks: IdeaCard, PayoffMatrix, GameTree, BarsChart, DataTable, RuleBox, SimpleBox, ChapterPager, EmptyState, AppError
src/modules/shared/layouts/DefaultLayout.vue   sidebar + topbar + search
src/modules/curriculum/          HomeView, LevelsView, LevelView + routes.ts
src/modules/library/             LibraryView, BookView, ChapterView + routes.ts
src/modules/concepts/            GlossaryView, ConceptView + routes.ts
src/modules/exercises/           ExercisesView + routes.ts
src/modules/notes/               NotesView (notes, bookmarks, backup) + routes.ts
src/modules/search/              SearchView + useSearch.ts + routes.ts
tests/                           vitest specs
tools/                           extract_chapters.py, html_to_json.py (Art of Strategy migration), validate.ts
```

---

### Task 1: Scaffold project (ADRAU pattern) with test runner

**Files:** Create `package.json`, `vite.config.ts`, `vitest.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `tailwind.config.js`, `postcss.config.js`, `index.html`, `env.d.ts`, `.gitignore`, `src/main.ts`, `src/App.vue`, `src/assets/main.css`, `tests/smoke.spec.ts`.

**Interfaces:** Produces npm scripts `dev`, `build-only`, `type-check`, `test`.

- [ ] Step 1: `package.json` dependencies: vue ^3.5.12, vue-router ^4.4.5, pinia ^2.2.4, primevue ^4.2.2, @primevue/themes ^4.2.2, @vueuse/core ^11.2.0, @tabler/icons-vue ^3.22.0, dexie ^4.0.10. Dev: vite ^5.4.10, @vitejs/plugin-vue ^5.1.4, typescript ~5.6.0, vue-tsc ^2.1.6, @vue/tsconfig ^0.5.1, @tsconfig/node20, @types/node ^20, tailwindcss ^3.4.15, postcss, autoprefixer, vitest ^2.1.8, @vue/test-utils ^2.4.6, jsdom ^25, fake-indexeddb ^6.0.0, tsx ^4.
  Scripts: `"dev":"vite"`, `"build-only":"vite build"`, `"type-check":"vue-tsc --build --force"`, `"test":"vitest run"`, `"validate":"tsx tools/validate.ts"`.
- [ ] Step 2: Write `tests/smoke.spec.ts`: `import { describe, it, expect } from 'vitest'; describe('smoke',()=>it('runs',()=>expect(1+1).toBe(2)))`. Run `npm run test` → PASS.
- [ ] Step 3: Configs copied from ADRAU Client pattern (alias `@`, `resolveJsonModule`, tailwind `darkMode:'class'`, content globs) with tokens: `--gt-bg`, `--gt-surface`, `--gt-ink`, `--gt-muted`, `--gt-line`, `--gt-red`, `--gt-teal`, `--gt-gold`, `--gt-violet` (+ soft variants) in light and `.dark`. Fonts: Unbounded (display), Nunito Sans (body), IBM Plex Mono (mono) via Google Fonts link in `index.html`.
- [ ] Step 4: `npm run type-check && npm run build-only` → exit 0.
- [ ] Step 5: Commit `chore: scaffold Game Theory (Vue 3 + Vite + Tailwind + PrimeVue + Dexie)`.

### Task 2: Content schema and validator

**Files:** Create `src/content/schema.ts`, `tests/schema.spec.ts`.

**Interfaces — Produces:**
```ts
export type Color = 'red'|'teal'|'gold'|'violet'
export interface MatrixDiagram { type:'matrix'; caption?:string; rowLabel:string; colLabel:string; rows:string[]; cols:string[]; cells:{ text:string; mark?:'best'|'trap' }[][]; note?:string }
export interface TreeDiagram { type:'tree'; caption?:string; root:string; branches:{ who:string; detail?:string; outcome:string; result:'win'|'lose'|'risk' }[]; note?:string }
export interface BarsDiagram { type:'bars'; caption?:string; bars:{ label:string; value:string; pct:number; color?:Color }[]; note?:string }
export interface TableDiagram { type:'table'; caption?:string; headers:string[]; rows:string[][]; note?:string }
export type Diagram = MatrixDiagram|TreeDiagram|BarsDiagram|TableDiagram
export interface Idea { title:string; story:string; simple:string; lesson:string; life:string; crossRef?:string; diagram?:Diagram }
export interface CaseStudy { title:string; setup:string; steps:string[]; solution:string; life?:string; diagram?:Diagram }
export interface Exercise { id:string; statement:string; solution:string[]; source?:string }
export interface Chapter { number:number; title:string; centralIdea:string; centralNote?:string; lede:string; simple:string[]; rules:{ label:string; text:string; note?:string }[]; ideas:Idea[]; case?:CaseStudy; leaderChecks:{ title:string; text:string }[]; morals:{ title:string; text:string }[]; keyTerms:string[]; exercises:Exercise[] }
export interface Book { slug:string; title:string; titleEs?:string; author:string; year?:number; level:1|2|3|4|5; order:number; version:number; sourceNote?:string; intro:string; whyItMatters:string; chapters:Chapter[] }
export interface Concept { slug:string; term:string; english?:string; definition:string }
export interface Level { level:1|2|3|4|5; title:string; subtitle:string; intro:string; outcomes:string[]; books:string[]; capstone:{ title:string; text:string; cases:{ title:string; text:string }[] } }
export interface Curriculum { title:string; intro:string; levels:Level[] }
export interface ValidationIssue { path:string; message:string }
export function validateBook(b:unknown, conceptSlugs:Set<string>): ValidationIssue[]
export function validateConcepts(c:unknown): ValidationIssue[]
export function validateCurriculum(c:unknown, bookSlugs:Set<string>): ValidationIssue[]
```
- [ ] Step 1: Tests: valid minimal book → `[]`; missing `title` → issue path `title`; chapter keyTerm not in concepts → issue `chapters[0].keyTerms[0]`; matrix row count ≠ cells length → issue; duplicate chapter numbers → issue; curriculum referencing unknown book → issue.
- [ ] Step 2: Run → FAIL. Step 3: implement with small helpers `str(o,k,path)`, `arr(...)`. Step 4: PASS. Step 5: Commit `feat(content): schema y validador`.

### Task 3: Dexie database, seed and backup

**Files:** Create `src/db/database.ts`, `src/db/seed.ts`, `src/db/backup.ts`, `tests/db.spec.ts` (uses `fake-indexeddb/auto`).

**Interfaces — Produces:**
```ts
// database.ts
export interface BookRow extends Omit<Book,'chapters'> { chapterCount:number }
export interface ChapterRow extends Chapter { bookSlug:string }
export interface ConceptLinkRow { id?:number; conceptSlug:string; bookSlug:string; chapter:number }
export interface ExerciseRow extends Exercise { bookSlug:string; chapter:number }
export interface ProgressRow { bookSlug:string; chapter:number; readAt:string }
export interface NoteRow { id?:number; bookSlug?:string; chapter?:number; conceptSlug?:string; text:string; createdAt:string; updatedAt:string }
export interface BookmarkRow { id?:number; label:string; route:string; createdAt:string }
export class GTDatabase extends Dexie { books; chapters; concepts; conceptLinks; exercises; progress; notes; bookmarks; meta }
export const db: GTDatabase   // name 'game-theory'
// schema v1:
// books:'slug,level,order', chapters:'[bookSlug+number],bookSlug', concepts:'slug',
// conceptLinks:'++id,conceptSlug,bookSlug,[bookSlug+chapter]', exercises:'id,[bookSlug+chapter],bookSlug',
// progress:'[bookSlug+chapter],bookSlug', notes:'++id,bookSlug,conceptSlug,[bookSlug+chapter]', bookmarks:'++id', meta:'key'
// seed.ts
export interface ContentBundle { books:Book[]; concepts:Concept[]; curriculum:Curriculum }
export interface SeedResult { seeded:string[]; skipped:string[]; invalid:{ slug:string; issues:ValidationIssue[] }[] }
export async function seedContent(db:GTDatabase, bundle:ContentBundle, opts?:{ force?:boolean }): Promise<SeedResult>
// backup.ts
export interface UserBackup { app:'game-theory'; version:1; exportedAt:string; progress:ProgressRow[]; notes:NoteRow[]; bookmarks:BookmarkRow[] }
export async function exportUserData(db:GTDatabase): Promise<UserBackup>
export async function importUserData(db:GTDatabase, data:unknown, mode:'merge'|'replace'): Promise<{ progress:number; notes:number; bookmarks:number }>
```
- [ ] Step 1: Tests: seed inserts books/chapters/concepts/links/exercises; second seed with same versions → all `skipped`; bump version → only that book reseeded, its old chapters removed; seed never touches progress/notes/bookmarks; invalid book → in `invalid`, others seeded; curriculum stored in `meta` key `curriculum`; export→import(replace) round-trip equals; import rejects object without `app:'game-theory'`.
- [ ] Step 2: FAIL. Step 3: implement (`db.transaction('rw', [...content tables], ...)`). Step 4: PASS. Step 5: Commit `feat(db): Dexie, siembra por versión y respaldo`.

### Task 4: Migrate *The Art of Strategy* to JSON + concepts + curriculum

**Files:** Create `tools/html_to_json.py`, `tools/validate.ts`, `src/content/books/art-of-strategy.json`, `src/content/concepts.json`, `src/content/curriculum.json`, `src/content/index.ts`.

**Interfaces:** `src/content/index.ts` exports `bundle: ContentBundle` using `import.meta.glob('./books/*.json',{eager:true,import:'default'})`. `tools/validate.ts` loads all JSON, runs validators, exits 1 on issues and prints `path: message`.
- [ ] Step 1: `html_to_json.py` parses `C:\Users\gamparo\Downloads\El Arte de la Estrategia - Capitulo 1.html` (BeautifulSoup/html.parser) panel by panel into the `Chapter` shape (header → title/lede/centralIdea; `.case` simple section → `simple[]`; `.rule` → rules; `.tale` → ideas with `.story/.simple/.lesson/.life/.chap` and first diagram converted; case study; `.checks` → leaderChecks; `.moral` → morals; `.term` → glossary entries collected into concepts with slugified terms).
- [ ] Step 2: Write `curriculum.json` with the 5 levels and 12 book slugs: `art-of-strategy`, `thinking-strategically`, `games-of-strategy`, `osborne-intro-game-theory`, `bonanno-game-theory`, `strategy-of-conflict`, `evolution-of-cooperation`, `never-split-the-difference`, `influence`, `good-strategy-bad-strategy`, `48-laws-of-power`, `dictators-handbook`. Book JSONs that do not exist yet are allowed: curriculum validator warns (not fails) for missing books, marking them "en preparación" in UI.
- [ ] Step 3: `npm run validate` → 0 issues. Commit `feat(content): Art of Strategy migrado, glosario y currículo`.

### Task 5: Shell, layout, router, DB bootstrap

**Files:** `src/main.ts`, `src/App.vue`, `src/router/index.ts`, `src/stores/layout.ts`, `src/stores/progress.ts`, `src/modules/shared/layouts/DefaultLayout.vue`, `src/modules/shared/components/AppError.vue`, `src/modules/shared/composables/useLive.ts` (wrap Dexie `liveQuery` into a Vue ref).

**Interfaces:** `useLive<T>(fn:()=>Promise<T>, initial:T): Ref<T>`; `useProgressStore()` → `markRead(bookSlug, n)`, `unmarkRead`, `isRead(bookSlug,n)`, live `readSet`. App boot: `seedContent(db,bundle)`; status `'loading'|'ready'|'error'`; error UI shows message + buttons "Reintentar" and "Reconstruir contenido" (`seedContent(...,{force:true})`). Router: `createWebHashHistory()`, routes from modules, title `Game Theory`.
- [ ] Steps: test `useLive` updates when table changes (fake-indexeddb); implement; layout with sidebar (Inicio, Especialización, Biblioteca, Conceptos, Ejercicios, Notas), search box → `/buscar?q=`, dark toggle; type-check + build; commit.

### Task 6: Chapter block components

**Files:** `src/modules/shared/components/{RuleBox,SimpleBox,IdeaCard,PayoffMatrix,GameTree,BarsChart,DataTable,DiagramView,ChapterPager}.vue`, `tests/components.spec.ts`.

**Interfaces:** `DiagramView` props `{ diagram: Diagram }` dispatches by `type`. `IdeaCard` props `{ idea: Idea; index:number }` (chip color cycles red/teal/gold/violet). `ChapterPager` props `{ bookSlug:string; prev?:number; next?:number; nextTitle?:string }`.
- [ ] Steps: tests mount each with sample data and assert text/marks (`.best`, `.trap`, bar width style); implement; commit.

### Task 7: Curriculum and library views

**Files:** `src/modules/curriculum/{routes.ts,views/HomeView.vue,views/LevelsView.vue,views/LevelView.vue}`, `src/modules/library/{routes.ts,views/LibraryView.vue,views/BookView.vue,views/ChapterView.vue}`.

Routes: `/` home, `/especializacion`, `/especializacion/:level`, `/biblioteca`, `/libro/:slug`, `/libro/:slug/:chapter`.
ChapterView renders: header (title, lede, central idea), "En palabras simples", rules, ideas (IdeaCard grid), case, "Cómo aplicarlo como líder", lessons, key terms (links to `/concepto/:slug`), exercises (collapsible solutions), chapter notes (add/edit/delete), bookmark button, "Marcar como leído", pager. BookView: intro, sourceNote banner, chapter list with read status and progress %. Home: global progress, current level, "Seguir leyendo" (first unread chapter in curriculum order).
- [ ] Steps: component tests for ChapterView with seeded fake DB; implement; browser check; commit.

### Task 8: Concepts, exercises, notes/bookmarks/backup, search

**Files:** `src/modules/concepts/*`, `src/modules/exercises/*`, `src/modules/notes/*`, `src/modules/search/{routes.ts,useSearch.ts,views/SearchView.vue}`, `tests/search.spec.ts`.

`useSearch(q)`: case/accents-insensitive (`normalize('NFD').replace(/\p{Diacritic}/gu,'')`) over book titles, chapter titles, idea titles/stories, concept terms/definitions; returns `{ kind:'book'|'chapter'|'idea'|'concept'; title; snippet; route }[]` limited to 50.
NotesView: list notes/bookmarks, export (download JSON via Blob + anchor), import (file input, merge/replace with in-page confirmation).
- [ ] Steps: test search normalization and ranking; implement; browser check; commit. **Phase 1 done**: test/type-check/build green.

### Task 9: Content pipeline for remaining books

**Files:** `tools/extract_chapters.py` (per-book page ranges → `work/<slug>/chNN.txt`), `tools/CONTENT_SPEC.md` (agent instructions: JSON shape = `Chapter`, Spanish, rules from Global Constraints, add new concepts to `work/<slug>/concepts.json`), merge script `tools/merge_book.py` (combine chapter JSONs + book meta → `src/content/books/<slug>.json`, merge concepts).
- [ ] Steps: extract all books; dispatch parallel agents per 2–3 chapters; merge; `npm run validate`; fix issues; commit per book.

### Task 10: Phases 2–4 content
- Phase 2: thinking-strategically (only material not in Art of Strategy), strategy-of-conflict, evolution-of-cooperation.
- Phase 3: osborne-intro-game-theory, bonanno-game-theory (with solved exercises from each chapter), games-of-strategy (from TOC, flagged).
- Phase 4: never-split-the-difference, influence, good-strategy-bad-strategy, 48-laws-of-power (each law analyzed with game theory + ethical limit), dictators-handbook.
- [ ] Each book: validate, seed in app, spot-check in browser, commit.

### Task 11: Phase 5 integration
- [ ] Level intros and capstones in `curriculum.json` written after all books exist; concept map: concept page lists all appearances; dedupe/merge concepts across books; final test/type-check/build and browser walkthrough; commit `feat: especialización completa`.
