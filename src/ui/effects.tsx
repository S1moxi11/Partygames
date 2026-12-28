import { useEffect, useRef } from 'react'
import { COLORS } from '@/core/players'
import { Cover } from './Cover'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  spin: number
  angle: number
  color: string
  life: number
  round: boolean
}

const random = (min: number, max: number) => min + Math.random() * (max - min)
const oneOf = <T,>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)] as T

function confetti(width: number, height: number): Particle[] {
  const count = Math.min(170, Math.round(width / 2.6))
  return Array.from({ length: count }, (_, i) => {
    // Deux canons, un dans chaque coin du bas.
    const left = i % 2 === 0
    const angle = left ? random(-1.35, -0.85) : random(-2.29, -1.79)
    const speed = random(0.62, 1.25) * height
    return {
      x: left ? -10 : width + 10,
      y: height * 0.82,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: random(6, 12),
      spin: random(-9, 9),
      angle: random(0, 6),
      color: oneOf(COLORS),
      life: random(2.4, 3.8),
      round: Math.random() < 0.25,
    }
  })
}

const FIRE = ['#fff4c2', '#ffd23f', '#ff9f1c', '#ff6b3d', '#e5383b']

function sparks(width: number, height: number): Particle[] {
  return Array.from({ length: 120 }, () => {
    const angle = random(0, Math.PI * 2)
    const speed = random(0.15, 1.5) * width
    return {
      x: width / 2,
      y: height * 0.42,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: random(3, 13),
      spin: 0,
      angle: 0,
      color: oneOf(FIRE),
      life: random(0.5, 1.5),
      round: true,
    }
  })
}

/** Particules dessinées sur un canvas, qui s'arrête de lui-même. */
function Particles({ kind }: { kind: 'confetti' | 'explosion' }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const { clientWidth: width, clientHeight: height } = canvas
    const ratio = Math.min(2, devicePixelRatio)
    canvas.width = width * ratio
    canvas.height = height * ratio
    ctx.scale(ratio, ratio)

    const fire = kind === 'explosion'
    const gravity = fire ? height * 0.5 : height * 0.95
    const drag = fire ? 2.4 : 1.15
    let particles = fire ? sparks(width, height) : confetti(width, height)
    let last = performance.now()
    let age = 0
    let frame = 0

    const draw = (time: number) => {
      const dt = Math.min(0.04, (time - last) / 1000)
      last = time
      age += dt
      ctx.clearRect(0, 0, width, height)
      if (fire) ctx.globalCompositeOperation = 'lighter'
      for (const p of particles) {
        const slow = Math.exp(-drag * dt)
        p.vx *= slow
        p.vy = p.vy * slow + gravity * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.angle += p.spin * dt
        const left = 1 - age / p.life
        if (left <= 0) continue
        ctx.globalAlpha = Math.min(1, left * (fire ? 1.3 : 4))
        ctx.fillStyle = p.color
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.angle)
        if (p.round) {
          ctx.beginPath()
          ctx.arc(0, 0, (p.size / 2) * (fire ? 0.4 + left : 1), 0, Math.PI * 2)
          ctx.fill()
        } else {
          // Le papillonnement vient de la hauteur qui s'écrase et se redresse.
          const flutter = Math.cos(p.angle * 1.7)
          ctx.fillRect(-p.size / 2, (-p.size / 4) * flutter, p.size, (p.size / 2) * flutter)
        }
        ctx.restore()
      }
      particles = particles.filter((p) => age < p.life && p.y < height + 40)
      if (particles.length > 0) frame = requestAnimationFrame(draw)
      else ctx.clearRect(0, 0, width, height)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [kind])

  return <canvas ref={ref} className="absolute inset-0 size-full" />
}

export function Confetti() {
  return (
    <Cover aria-hidden className="inset-0 z-40">
      <Particles kind="confetti" />
    </Cover>
  )
}

/** Éclair blanc, onde de choc et étincelles. */
export function Explosion() {
  return (
    <Cover aria-hidden className="inset-0 z-40 overflow-hidden">
      <div className="blast-wave absolute top-[42%] left-1/2 size-[180vmax] rounded-full" />
      <div className="blast-flash absolute inset-0 bg-white" />
      <Particles kind="explosion" />
    </Cover>
  )
}
