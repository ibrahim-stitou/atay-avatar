/** Everything the avatar says on its own. Darija in Latin script, with French for context. */

export function greeting(hour = new Date().getHours()): string {
  if (hour >= 5 && hour < 12) return pick(['Sbah lkhir ! ☀️ Un petit atay ?', 'Sbah nnour ! On commence la journée ? 🫖', 'Bonjour ! Labas ? ☀️'])
  if (hour >= 12 && hour < 18) return pick(['Salam ! Labas ? 🍵', 'Salam ! Atay l3chiya ? 🫖', 'Marhba bik ! 👋'])
  if (hour >= 18 && hour < 23) return pick(['Msa lkhir ! 🌙', 'Salam ! Une dernière tasse ? 🌙'])
  return pick(['Encore debout ? 🌙 Tu devrais dormir…', 'Msa lkhir… il est tard 😴'])
}

const IDLE = [
  'Shwiya b shwiya… petit à petit 🐢',
  'Atay bla n3na3 ? Mamnou3 ! 🌿',
  'Labas ? Ça avance ? 💪',
  'Zid chwiya d sokkar ? 🍬',
  'Bismillah, on y va ! 🚀',
  'Lkhedma mzyana ! Bon travail 👏',
  "L'atay se boit en trois verres. Tu en es où ? 🍵",
  "Besoin d'aide ? Clique sur moi 😉",
  'Respire… et une gorgée de thé 🌿',
  'Rah kolchi ghadi ykoun mzyan. Tout ira bien ✨'
]

const NIGHT = ['Il est tard… nod n3es ? 😴', 'La lanterne est allumée 🏮 Encore un peu de travail ?']

export function idleLine(hour = new Date().getHours()): string {
  if (hour >= 23 || hour < 5) return pick([...NIGHT, ...IDLE.slice(0, 3)])
  return pick(IDLE)
}

export const SIP = ['Mmm… bsaha 🍵', 'Ahh, atay mzyan 🌿', 'Rien de tel 😌', 'Slurp ☕']
export const CHEERS = ['Bsaha ! ✨', 'Voilà ! 🫖', 'Et hop, servi chaud 🍵']
export const OOPS = ['Oups… chi mochkil 😅', 'Aïe, ça a coulé à côté 😬']
export const WAKE = ['Ah ! Salam 👋', 'Hein ? Je dormais pas ! 😳', 'Rjje3ti ! Te revoilà 😄']
export const THINKING = ['Kan-fekker… 🤔', 'Je verse la réponse… 🫖', 'Ça infuse… 🍵']
export const HOVER = ['Clique pour discuter · glisse pour me déplacer', 'Un atay et une question ? 🫖', 'Clique sur le verre pour une gorgée 🍵']

export function breakNudge(minutes: number): string {
  return pick([`Ça fait ${minutes} min que tu bosses… pause atay ? 🫖`, `${minutes} min non-stop ! Lève-toi, étire-toi 🧘`, `Pause ! ${minutes} min d'affilée, ça mérite un verre 🍵`])
}

export function pick<T>(xs: T[]): T {
  return xs[Math.floor(Math.random() * xs.length)]
}

export const isNight = (h = new Date().getHours()) => h >= 19 || h < 7

// ---- interactions ----
export const GIGGLE = ['Hahaha ! Bezzaf ! 😂', 'Hhh safi safi ! 🤣', 'Des chatouilles ?! 😆', 'Hahaha… le thé va tomber ! 😂']
export const FLYING = ['Waaaaa ! 😱', 'Hbess ! Arrête ! 🌀']
export const LAND = ['Wa3ra… la tête qui tourne 😵‍💫', 'Bsaha l-atterrissage ! 🛬', 'Le thé est encore dans le verre ? 😅', 'Encore ! Encore ! 🤸']
export const DANCE = ['Yallah chaabi ! 💃', 'Fin l-orchestre ?! 🥁', 'Chaabi time ! 🎶']

// ---- tea level ----
export const EMPTY = ['Ma kayn atay, ma kayn khedma 😤 · clique sur la menthe 🌿', 'Le berrad est vide… 🫖 clique sur la menthe']
export const LOW = ['Le berrad se vide… 🫖', 'Il reste un fond de thé… pense à la menthe 🌿']
export const BREWING = ['Kan-wjjed atay jdid… 🌿', 'Menthe, sucre, thé vert… 🍃']
export const BREWED = ['Atay wajed ! Bsaha 🫖✨', 'Thé tout frais, servi ! 🍵']
export const NOTHING_TO_POUR = 'Ma kayn walou… le berrad est vide 😅'

// ---- streaks & badges ----
export function streakLine(n: number): string {
  if (n >= 30) return `🔥 ${n} jours d'affilée ! T'es une légende 👑`
  if (n >= 7) return `🔥 ${n} jours d'affilée ensemble ! Tbarkallah`
  return `🔥 ${n} jours d'affilée ensemble !`
}
export const BADGE_EXTRA: Record<string, string> = {
  'days-30': 'Atay porte maintenant le tarbouche 🎩',
  'days-100': 'Le berrad devient doré ✨'
}

// ---- pomodoro des 3 verres ----
export const POMODORO = {
  start: '1er verre, amer comme la vie ☕ · 25 min, yallah !',
  glass2: "2e verre, fort comme l'amour ❤️ · on y retourne !",
  glass3: '3e verre, doux comme la mort 🍯 · dernier effort !',
  break: 'Pause 5 min 🌿 · lève-toi, bois un verre',
  longBreak: '3 verres bus ! 🏆 Grande pause de 15 min',
  done: 'Pause finie. Un autre ? Ctrl+Alt+P 🫖',
  stop: 'Pomodoro arrêté. Shwiya b shwiya 🐢'
}

// ---- Ramadan ----
export const FASTING = ['Sayem ! J\'attends le ftour 😅🌙', 'Pas avant le ftour… 🌙']
export const IFTAR = 'Ftour ! Bsaha 🍲🌙 Allah ytqbbel'
export const iftarSoon = (min: number) => `Ftour dans ${min} min… shwiya sber 🌙`
export const SHEEP = ['Baaa 🐑', 'Mééé ! 🐑', '🐑 …']
