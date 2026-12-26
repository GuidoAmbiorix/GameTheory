import { adultArea } from '@/content/adult'

// Las especializaciones: los asientos de la mesa. Cada libro pertenece a una sola.
export interface Specialty {
  id: string
  name: string
  trains: string
  books: string[]
  /** Libros de la segunda parte, fuera de los diez niveles: cada uno trae los suyos. */
  applied?: string[]
  /** Solo para adultos: no sale en la portada como acción del día. */
  adult?: boolean
  /** Se aprende con cursos, no con libros: su avance viene de las lecciones. */
  courses?: boolean
  /** Trazos del emblema en una caja de 24×24. */
  icon: string
}

export const SPECIALTIES: readonly Specialty[] = [
  {
    id: 'estrategia',
    name: 'Estrategia',
    trains: 'Teoría de juegos: anticipar lo que harán los demás y elegir tu mejor jugada.',
    books: ['art-of-strategy', 'thinking-strategically', 'games-of-strategy', 'osborne-intro-game-theory', 'gibbons-game-theory', 'bonanno-game-theory', 'strategy-of-conflict', 'evolution-of-cooperation', 'complexity-of-cooperation', 'logic-of-collective-action', 'behavioral-game-theory', 'good-strategy-bad-strategy', 'who-gets-what', 'algorithmic-game-theory'],
    icon: 'M12 3l9 9-9 9-9-9zM12 3v18M3 12h18',
  },
  {
    id: 'influencia',
    name: 'Influencia',
    trains: 'Negociar, persuadir y leer el poder.',
    books: ['getting-to-yes', 'never-split-the-difference', 'influence', 'supercommunicators', 'crucial-conversations', 'power-pfeffer', '48-laws-of-power', 'dictators-handbook', 'pre-suasion', 'bargaining-for-advantage', 'difficult-conversations', '3-d-negotiation', 'how-to-win-friends', 'the-laws-of-human-nature'],
    icon: 'M3 12a5.500 5.500 0 1 0 11 0a5.500 5.500 0 1 0-11 0M10 12a5.500 5.500 0 1 0 11 0a5.500 5.500 0 1 0-11 0',
  },
  {
    id: 'mando',
    name: 'Mando',
    trains: 'Dirigir personas, dar feedback y organizar equipos.',
    books: ['five-dysfunctions', 'managers-path', 'staff-engineer', 'elegant-puzzle', 'team-topologies', 'accelerate', 'high-output-management', 'radical-candor', 'the-effective-executive', 'the-culture-code', 'turn-the-ship-around', 'multipliers', 'drive', 'the-hard-thing-about-hard-things'],
    icon: 'M4 18V7l4 4 4-7 4 7 4-4v11zM4 21h16',
  },
  {
    id: 'juicio',
    name: 'Juicio',
    trains: 'Decidir con dudas, calibrarte y evitar sesgos.',
    books: ['thinking-in-bets', 'superforecasting', 'thinking-fast-and-slow', 'noise', 'thinking-in-systems', 'undercover-economist', 'the-scout-mindset', 'decisive', 'sources-of-power', 'psychology-of-intelligence-analysis', 'fooled-by-randomness', 'nudge', 'algorithms-to-live-by'],
    icon: 'M12 4v17M5 7h14M8 21h8M5 7l-3 7h6zM19 7l-3 7h6z',
  },
  { id: 'palabra', name: 'Palabra', trains: 'Hablar, escribir y debatir con claridad.', books: ['made-to-stick', 'the-pyramid-principle', 'thank-you-for-arguing', 'rhetoric', 'ted-talks', 'on-writing-well', 'the-sense-of-style'], icon: 'M4 20C8 9 13 5 20 4c0 8-5 12-12 12M4 20l8-8' },
  { id: 'capital', name: 'Capital', trains: 'Entender el dinero, los negocios y la inversión.', books: ['psychology-of-money', 'financial-intelligence', '7-powers', 'the-intelligent-investor', 'a-random-walk-down-wall-street', 'the-most-important-thing', 'poor-charlies-almanack', 'zero-to-one'], icon: 'M4 21v-8h4v8M10 21V8h4v13M16 21V3h4v18M2 21h20' },
  { id: 'mente', name: 'Mente', trains: 'Memoria, atención, aprendizaje y hábitos.', books: ['make-it-stick', 'atomic-habits', 'a-mind-for-numbers', 'peak', 'moonwalking-with-einstein', 'deep-work', 'attention-span'], icon: 'M2 12c5-8 15-8 20 0-5 8-15 8-20 0zM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0' },
  { id: 'logica', name: 'Lógica', trains: 'Argumentos, falacias y probabilidad.', books: ['rulebook-for-arguments', 'how-to-solve-it', 'the-art-of-statistics', 'forall-x', 'introduction-to-probability', 'the-book-of-why'], icon: 'M12 3l9 17H3zM12 10v5M7.500 15h9' },
  { id: 'historia', name: 'Historia', trains: 'Estrategia militar, diplomacia e imperios.', books: ['art-of-war', 'the-prince', 'strategy-a-history', 'on-war', 'peloponnesian-war', 'strategy-liddell-hart', 'diplomacy'], icon: 'M12 2l2.500 12h-5zM6 14h12M12 14v8' },
  { id: 'idiomas', name: 'Idiomas', trains: 'Hablar, entender y leer otro idioma desde el primer día.', books: [], courses: true, icon: 'M3 4h11v8H8l-3 3v-3H3zM16 9h5v8h-2v3l-3-3h-6v-3' },
  ...(adultArea ? [adultArea.specialty] : []),
]

export const specialtyOf = (book: string) => SPECIALTIES.find((s) => s.books.includes(book))
export const specialtyById = (id: string) => SPECIALTIES.find((s) => s.id === id)

export interface Seat extends Specialty {
  read: number
  total: number
  /** Parte de sus capítulos ya leída, de 0 a 1. */
  share: number
}

/** `extra` trae lo hecho en las especializaciones que no se miden en capítulos. */
export function seatsFrom(progress: { book: { slug: string }; read: number; total: number }[], extra: Record<string, { read: number; total: number }> = {}): Seat[] {
  return SPECIALTIES.map((s) => {
    const mine = progress.filter((p) => s.books.includes(p.book.slug))
    const read = mine.reduce((n, p) => n + p.read, extra[s.id]?.read ?? 0)
    const total = mine.reduce((n, p) => n + p.total, extra[s.id]?.total ?? 0)
    return { ...s, read, total, share: total ? read / total : 0 }
  })
}
