import { adultBooks } from './adult'

// Títulos de todos los libros de la especialización, para mostrarlos aunque su contenido todavía no esté cargado.
export const catalog: Record<string, { title: string; author: string }> = {
  "art-of-strategy": {
    "title": "The Art of Strategy",
    "author": "Avinash K. Dixit y Barry J. Nalebuff"
  },
  "thinking-in-bets": {
    "title": "Thinking in Bets",
    "author": "Annie Duke"
  },
  "thinking-strategically": {
    "title": "Thinking Strategically",
    "author": "Avinash K. Dixit y Barry J. Nalebuff"
  },
  "superforecasting": {
    "title": "Superforecasting",
    "author": "Philip E. Tetlock y Dan Gardner"
  },
  "games-of-strategy": {
    "title": "Games of Strategy",
    "author": "Avinash Dixit, Susan Skeath y David Reiley"
  },
  "osborne-intro-game-theory": {
    "title": "An Introduction to Game Theory",
    "author": "Martin J. Osborne"
  },
  "gibbons-game-theory": {
    "title": "Game Theory for Applied Economists",
    "author": "Robert Gibbons"
  },
  "bonanno-game-theory": {
    "title": "Game Theory",
    "author": "Giacomo Bonanno"
  },
  "strategy-of-conflict": {
    "title": "The Strategy of Conflict",
    "author": "Thomas C. Schelling"
  },
  "evolution-of-cooperation": {
    "title": "The Evolution of Cooperation",
    "author": "Robert Axelrod"
  },
  "complexity-of-cooperation": {
    "title": "The Complexity of Cooperation",
    "author": "Robert Axelrod"
  },
  "logic-of-collective-action": {
    "title": "The Logic of Collective Action",
    "author": "Mancur Olson"
  },
  "behavioral-game-theory": {
    "title": "Behavioral Game Theory",
    "author": "Heinrich H. Nax"
  },
  "getting-to-yes": {
    "title": "Getting to Yes",
    "author": "Roger Fisher y William Ury"
  },
  "never-split-the-difference": {
    "title": "Never Split the Difference",
    "author": "Chris Voss"
  },
  "influence": {
    "title": "Influence: The Psychology of Persuasion",
    "author": "Robert B. Cialdini"
  },
  "supercommunicators": {
    "title": "Supercommunicators",
    "author": "Charles Duhigg"
  },
  "five-dysfunctions": {
    "title": "The Five Dysfunctions of a Team",
    "author": "Patrick Lencioni"
  },
  "managers-path": {
    "title": "The Manager's Path",
    "author": "Camille Fournier"
  },
  "good-strategy-bad-strategy": {
    "title": "Good Strategy / Bad Strategy",
    "author": "Richard Rumelt"
  },
  "power-pfeffer": {
    "title": "Power: Why Some People Have It and Others Don't",
    "author": "Jeffrey Pfeffer"
  },
  "48-laws-of-power": {
    "title": "The 48 Laws of Power",
    "author": "Robert Greene"
  },
  "dictators-handbook": {
    "title": "The Dictator's Handbook",
    "author": "Bruce Bueno de Mesquita y Alastair Smith"
  },
  "who-gets-what": {
    "title": "Who Gets What — and Why",
    "author": "Alvin E. Roth"
  },
  "undercover-economist": {
    "title": "The Undercover Economist",
    "author": "Tim Harford"
  },
  "algorithmic-game-theory": {
    "title": "Twenty Lectures on Algorithmic Game Theory",
    "author": "Tim Roughgarden"
  },
  "thinking-fast-and-slow": {
    "title": "Thinking, Fast and Slow",
    "author": "Daniel Kahneman"
  },
  "noise": {
    "title": "Noise: A Flaw in Human Judgment",
    "author": "Daniel Kahneman, Olivier Sibony y Cass R. Sunstein"
  },
  "thinking-in-systems": {
    "title": "Thinking in Systems",
    "author": "Donella H. Meadows"
  },
  "staff-engineer": {
    "title": "Staff Engineer",
    "author": "Will Larson"
  },
  "elegant-puzzle": {
    "title": "An Elegant Puzzle",
    "author": "Will Larson"
  },
  "team-topologies": {
    "title": "Team Topologies",
    "author": "Matthew Skelton y Manuel Pais"
  },
  "accelerate": {
    "title": "Accelerate",
    "author": "Nicole Forsgren, Jez Humble y Gene Kim"
  },
  "high-output-management": {
    "title": "High Output Management",
    "author": "Andrew S. Grove"
  },
  "radical-candor": {
    "title": "Radical Candor",
    "author": "Kim Scott"
  },
  "crucial-conversations": {
    "title": "Crucial Conversations",
    "author": "Kerry Patterson, Joseph Grenny, Ron McMillan y Al Switzler"
  },
  "make-it-stick": {
    "title": "Make It Stick",
    "author": "Peter C. Brown, Henry L. Roediger III y Mark A. McDaniel"
  },
  "made-to-stick": {
    "title": "Made to Stick",
    "author": "Chip Heath y Dan Heath"
  },
  "psychology-of-money": {
    "title": "The Psychology of Money",
    "author": "Morgan Housel"
  },
  "rulebook-for-arguments": {
    "title": "A Rulebook for Arguments",
    "author": "Anthony Weston"
  },
  "art-of-war": {
    "title": "The Art of War",
    "author": "Sun Tzu"
  },
  "bargaining-for-advantage": {"title": "Bargaining for Advantage", "author": "G. Richard Shell"},
  "difficult-conversations": {"title": "Difficult Conversations", "author": "Douglas Stone, Bruce Patton y Sheila Heen"},
  "pre-suasion": {"title": "Pre-Suasion", "author": "Robert B. Cialdini"},
  "3-d-negotiation": {"title": "3-D Negotiation", "author": "David A. Lax y James K. Sebenius"},
  "how-to-win-friends": {"title": "How to Win Friends and Influence People", "author": "Dale Carnegie"},
  "the-laws-of-human-nature": {"title": "The Laws of Human Nature", "author": "Robert Greene"},
  "the-effective-executive": {"title": "The Effective Executive", "author": "Peter F. Drucker"},
  "turn-the-ship-around": {"title": "Turn the Ship Around!", "author": "L. David Marquet"},
  "the-culture-code": {"title": "The Culture Code", "author": "Daniel Coyle"},
  "multipliers": {"title": "Multipliers", "author": "Liz Wiseman"},
  "drive": {"title": "Drive", "author": "Daniel H. Pink"},
  "the-hard-thing-about-hard-things": {"title": "The Hard Thing About Hard Things", "author": "Ben Horowitz"},
  "the-scout-mindset": {"title": "The Scout Mindset", "author": "Julia Galef"},
  "sources-of-power": {"title": "Sources of Power", "author": "Gary Klein"},
  "psychology-of-intelligence-analysis": {"title": "Psychology of Intelligence Analysis", "author": "Richards J. Heuer Jr."},
  "decisive": {"title": "Decisive", "author": "Chip Heath y Dan Heath"},
  "fooled-by-randomness": {"title": "Fooled by Randomness", "author": "Nassim Nicholas Taleb"},
  "nudge": {"title": "Nudge", "author": "Richard H. Thaler y Cass R. Sunstein"},
  "algorithms-to-live-by": {"title": "Algorithms to Live By", "author": "Brian Christian y Tom Griffiths"},
  "thank-you-for-arguing": {"title": "Thank You for Arguing", "author": "Jay Heinrichs"},
  "the-pyramid-principle": {"title": "The Pyramid Principle", "author": "Barbara Minto"},
  "rhetoric": {"title": "Rhetoric", "author": "Aristóteles"},
  "ted-talks": {"title": "TED Talks", "author": "Chris Anderson"},
  "on-writing-well": {"title": "On Writing Well", "author": "William Zinsser"},
  "the-sense-of-style": {"title": "The Sense of Style", "author": "Steven Pinker"},
  "financial-intelligence": {"title": "Financial Intelligence", "author": "Karen Berman y Joe Knight"},
  "7-powers": {"title": "7 Powers", "author": "Hamilton Helmer"},
  "the-intelligent-investor": {"title": "The Intelligent Investor", "author": "Benjamin Graham"},
  "a-random-walk-down-wall-street": {"title": "A Random Walk Down Wall Street", "author": "Burton G. Malkiel"},
  "the-most-important-thing": {"title": "The Most Important Thing", "author": "Howard Marks"},
  "poor-charlies-almanack": {"title": "Poor Charlie's Almanack", "author": "Charles T. Munger"},
  "zero-to-one": {"title": "Zero to One", "author": "Peter Thiel y Blake Masters"},
  "peak": {"title": "Peak", "author": "Anders Ericsson y Robert Pool"},
  "atomic-habits": {"title": "Atomic Habits", "author": "James Clear"},
  "moonwalking-with-einstein": {"title": "Moonwalking with Einstein", "author": "Joshua Foer"},
  "deep-work": {"title": "Deep Work", "author": "Cal Newport"},
  "a-mind-for-numbers": {"title": "A Mind for Numbers", "author": "Barbara Oakley"},
  "attention-span": {"title": "Attention Span", "author": "Gloria Mark"},
  "how-to-solve-it": {"title": "How to Solve It", "author": "George Pólya"},
  "the-art-of-statistics": {"title": "The Art of Statistics", "author": "David Spiegelhalter"},
  "forall-x": {"title": "forall x", "author": "P. D. Magnus"},
  "introduction-to-probability": {"title": "Introduction to Probability", "author": "Joseph K. Blitzstein y Jessica Hwang"},
  "the-book-of-why": {"title": "The Book of Why", "author": "Judea Pearl y Dana Mackenzie"},
  "the-prince": {"title": "The Prince", "author": "Nicolás Maquiavelo"},
  "strategy-a-history": {"title": "Strategy: A History", "author": "Lawrence Freedman"},
  "on-war": {"title": "On War", "author": "Carl von Clausewitz"},
  "peloponnesian-war": {"title": "History of the Peloponnesian War", "author": "Tucídides"},
  "strategy-liddell-hart": {"title": "Strategy", "author": "B. H. Liddell Hart"},
  "diplomacy": {"title": "Diplomacy", "author": "Henry Kissinger"},
  ...Object.fromEntries(adultBooks.map((x) => [x.slug, { title: x.titleEs ?? x.title, author: x.author }])),
}
