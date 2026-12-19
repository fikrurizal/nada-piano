import { useEffect, useRef } from 'preact/hooks'
import type { Result } from '../engine/scoring'

export function Stars({ n, size = 20, of = 3, animate = false }: { n: number; size?: number; of?: number; animate?: boolean }) {
  return (
    <span class={animate ? 'stars pop' : 'stars'} aria-label={`${n} of ${of} stars`}>
      {Array.from({ length: of }, (_, i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" style={animate ? { animationDelay: `${0.25 + i * 0.25}s` } : undefined}>
          <path
            d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"
            fill={i < n ? '#ffb400' : '#e4dff0'}
            stroke={i < n ? '#e59f00' : '#d6d0e4'}
            stroke-width="1"
            stroke-linejoin="round"
          />
        </svg>
      ))}
    </span>
  )
}

export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!
    const g = c.getContext('2d')!
    const dpr = window.devicePixelRatio || 1
    c.width = c.clientWidth * dpr
    c.height = c.clientHeight * dpr
    g.scale(dpr, dpr)
    const W = c.clientWidth
    const H = c.clientHeight
    const colors = ['#6c4cf5', '#ff6b8b', '#ffb400', '#22b573', '#0fa3a3', '#ff9f1c']
    const parts = Array.from({ length: 120 }, () => ({
      x: W / 2 + (Math.random() - 0.5) * W * 0.3,
      y: H * 0.35,
      vx: (Math.random() - 0.5) * 9,
      vy: -Math.random() * 11 - 4,
      r: Math.random() * 6.28,
      vr: (Math.random() - 0.5) * 0.4,
      w: 6 + Math.random() * 6,
      c: colors[Math.floor(Math.random() * colors.length)],
    }))
    let raf = 0
    const t0 = performance.now()
    const tick = () => {
      g.clearRect(0, 0, W, H)
      for (const p of parts) {
        p.vy += 0.28
        p.vx *= 0.99
        p.x += p.vx
        p.y += p.vy
        p.r += p.vr
        g.save()
        g.translate(p.x, p.y)
        g.rotate(p.r)
        g.fillStyle = p.c
        g.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2)
        g.restore()
      }
      if (performance.now() - t0 < 4000) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} class="confetti" />
}

const PRAISE = [
  ['Keep going!', 'Practice makes progress. Try it once more.'],
  ['Nice work!', 'You got through it. A little more practice and it will shine.'],
  ['Great job!', 'That was really good.'],
  ['Amazing!', 'Nearly perfect. You nailed it!'],
]

export function ResultCard(p: {
  r: Result
  timed: boolean
  title: string
  primary: { label: string; onClick: () => void }
  secondary?: { label: string; onClick: () => void }
  tertiary?: { label: string; onClick: () => void }
}) {
  const [head, sub] = PRAISE[p.r.stars]
  return (
    <div class="result">
      {p.r.stars >= 2 && <Confetti />}
      <div class="result-card">
        <div class="eyebrow">{p.title}</div>
        <Stars n={p.r.stars} size={54} animate />
        <h1>{head}</h1>
        <p class="muted">{sub}</p>
        <div class="result-stats">
          <div><b>{p.r.accuracy}%</b><span>accuracy</span></div>
          {p.timed ? (
            <>
              <div><b class="ok">{p.r.perfect}</b><span>perfect</span></div>
              <div><b class="warn">{p.r.good}</b><span>{p.r.early > p.r.late ? 'a bit early' : p.r.late > 0 ? 'a bit late' : 'good'}</span></div>
              <div><b class="bad">{p.r.missed}</b><span>missed</span></div>
            </>
          ) : (
            <>
              <div><b class="ok">{p.r.perfect}</b><span>notes right</span></div>
              <div><b class="bad">{p.r.wrong}</b><span>wrong notes</span></div>
            </>
          )}
        </div>
        {p.timed && p.r.stars < 3 && <p class="tip">{tipFor(p.r)}</p>}
        <div class="result-actions">
          {p.secondary && (
            <button class="btn" onClick={p.secondary.onClick}>
              {p.secondary.label}
            </button>
          )}
          <button class="btn primary big" onClick={p.primary.onClick}>
            {p.primary.label}
          </button>
        </div>
        {p.tertiary && (
          <button class="link" onClick={p.tertiary.onClick}>
            {p.tertiary.label}
          </button>
        )}
      </div>
    </div>
  )
}

function tipFor(r: Result): string {
  if (r.missed > r.total * 0.3) return 'Tip: slow the speed down, or practise this part in Learn mode first.'
  if (r.early > r.late + 1) return 'Tip: you were rushing a little. Listen to the beat and wait for each note to reach the line.'
  if (r.late > r.early + 1) return 'Tip: you were a little late. Look ahead at the next note while you play this one.'
  if (r.wrong > 3) return 'Tip: watch for the glowing keys to find the right notes.'
  return 'Tip: play along with the band and keep a steady beat.'
}
