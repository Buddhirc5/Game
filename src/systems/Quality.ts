import type { Stage } from '../stage/Stage'
import type { ChristmasScene } from '../scene/ChristmasScene'
import { params } from '../app/config'

const RATIO = [2, 1.5, 1.1]

/** Three tiers. Watches the frame rate and steps down when it cannot keep up. */
export class Quality {
  tier = Math.max(0, ['high', 'mid', 'low'].indexOf(params.get('q') ?? ''))
  readonly locked = params.has('q')
  fps = 60
  private n = 0
  private sum = 0
  private settle = 1

  constructor(private scene: ChristmasScene) {}

  apply(stage: Stage) {
    stage.setPixelRatio(RATIO[this.tier]!)
    const sh = this.scene.sun.shadow, size = [1024, 1024, 512][this.tier]!
    if (sh.mapSize.x !== size) { sh.mapSize.set(size, size); sh.map?.dispose(); sh.map = null }
    this.settle = 1
    this.n = this.sum = 0
  }
  /** Shadow maps belong to one renderer, so drop them when moving between stages. */
  moved(stage: Stage) { const s = this.scene.sun.shadow; s.map?.dispose(); s.map = null; this.apply(stage) }

  frame(dt: number, stage: Stage) {
    if (this.settle > 0) { this.settle -= dt; return }
    this.n++
    this.sum += dt
    if (this.sum < 3) return
    this.fps = this.n / this.sum
    this.n = this.sum = 0
    if (!this.locked && this.fps < 28 && this.tier < 2) { this.tier++; this.apply(stage) }
  }
}
