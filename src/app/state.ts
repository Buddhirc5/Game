export type State =
  | 'landing' | 'loading' | 'scanning' | 'placing' | 'reveal' | 'play'
  | 'cinema' | 'game' | 'photo'

type Events = {
  state: State
  hint: string
  greeting: void
  card: void
  lights: number
  score: { score: number; left: number }
  gameover: number
}
type Fn<T> = (v: T) => void
const map = new Map<string, Set<Fn<never>>>()

export const bus = {
  on<K extends keyof Events>(k: K, f: Fn<Events[K]>) {
    if (!map.has(k)) map.set(k, new Set())
    map.get(k)!.add(f as Fn<never>)
  },
  emit<K extends keyof Events>(k: K, v: Events[K]) {
    map.get(k)?.forEach(f => (f as Fn<Events[K]>)(v))
  },
}

let current: State = 'landing'
export const getState = () => current
export function setState(s: State) {
  current = s
  document.body.dataset.state = s
  bus.emit('state', s)
}
