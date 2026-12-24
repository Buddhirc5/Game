declare const __LOGO__: string
declare const __CLIPS__: string[]
declare const __ENGINE_BYTES__: number

export const params = new URLSearchParams(location.search)

export const config = {
  brand: {
    name: 'Pan Asia Bank',
    department: 'Branch TSM Department',
    /** Filled at build time when public/brand/logo.svg or logo.png exists. */
    logo: __LOGO__,
  },
  shareUrl: location.origin + '/',
  theme: (params.get('theme') === 'newyear' ? 'newyear' : 'christmas') as 'christmas' | 'newyear',
  year: 2026,
  /** Filled at build time from public/video/clip-1.mp4 … clip-4.mp4. */
  clips: __CLIPS__,
  engineBytes: __ENGINE_BYTES__,
  flags: {
    ar: true, cinema: true, snowman: true, reindeer: true, elf: true, train: true,
    tuktuk: true, feast: true, village: true, game: true, clip: true,
  },
}

export const debug = params.get('debug') === '1'
export const forceRoom = params.get('mode') === 'room'
export const skipReveal = params.get('skip') === 'reveal'
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
