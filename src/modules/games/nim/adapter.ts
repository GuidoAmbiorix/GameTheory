import type { GameAdapter, Lesson } from '../types'
import { apply, initial, label, type NimMove, type NimState } from './rules'
import lessons from './lessons.json'

export const nimAdapter: GameAdapter<NimState, NimMove> = {
  initial: (setup) => initial((setup as { heaps: number[] }).heaps),
  apply,
  same: (a, b) => a.heap === b.heap && a.take === b.take,
  label,
}

export const nimLessons = lessons as Lesson<NimMove>[]
