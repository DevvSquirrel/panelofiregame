import { useEffect, useRef } from 'react'
import {
  FIRE_SPOTS,
  MAX_FIRE_INTENSITY,
  MAX_FOREST_RADIUS,
  WATER_STATIONS,
  worldTelemetry,
} from '../game/worldData'
import { useGameStore } from '../store/useGameStore'

const CANVAS_SIZE = 216
const HALF = CANVAS_SIZE / 2
const RADAR_R = 90
const SCALE = (RADAR_R - 8) / (MAX_FOREST_RADIUS + 4)

export function FirePanelHUD() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const priorityRef = useRef<HTMLSpanElement>(null)
  const waterDistRef = useRef<HTMLSpanElement>(null)

  const extinguished = useGameStore((s) => s.extinguished)
  const totalFires = useGameStore((s) => s.totalFires)

  useEffect(() => {
    let rafId = 0
    let lastDraw = 0

    const draw = (now: number) => {
      rafId = requestAnimationFrame(draw)
      if (now - lastDraw < 50) return
      lastDraw = now

      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      const px = worldTelemetry.playerX
      const pz = worldTelemetry.playerZ
      const yaw = worldTelemetry.playerYaw
      const intensities = worldTelemetry.fireIntensities
      const pulse = 0.6 + Math.sin(now * 0.007) * 0.4

      // Fundo escuro tático
      ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
      ctx.fillStyle = '#07140e'
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)

      // Área circular da floresta
      ctx.fillStyle = '#0e2418'
      ctx.beginPath()
      ctx.arc(HALF, HALF, RADAR_R, 0, Math.PI * 2)
      ctx.fill()

      ctx.strokeStyle = 'rgba(34, 197, 94, 0.45)'
      ctx.lineWidth = 1.5
      ctx.stroke()

      // Anéis de radar
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.16)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(HALF, HALF, RADAR_R * 0.66, 0, Math.PI * 2)
      ctx.arc(HALF, HALF, RADAR_R * 0.33, 0, Math.PI * 2)
      ctx.stroke()

      // Trilhas principais
      ctx.strokeStyle = 'rgba(146, 114, 84, 0.5)'
      ctx.lineWidth = 3.5
      ctx.beginPath()
      ctx.moveTo(HALF, HALF - RADAR_R + 4)
      ctx.lineTo(HALF, HALF + RADAR_R - 4)
      ctx.moveTo(HALF - RADAR_R + 4, HALF)
      ctx.lineTo(HALF + RADAR_R - 4, HALF)
      ctx.stroke()

      // Pontos cardeais
      ctx.fillStyle = '#94a3b8'
      ctx.font = 'bold 10px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('N', HALF, 13)
      ctx.fillText('S', HALF, CANVAS_SIZE - 4)
      ctx.fillText('O', 9, HALF + 3)
      ctx.fillText('L', CANVAS_SIZE - 9, HALF + 3)
      ctx.textAlign = 'left'

      // Estações de água (Base Central e Lago Oeste)
      for (const station of WATER_STATIONS) {
        const mx = HALF + station.position[0] * SCALE
        const mz = HALF + station.position[2] * SCALE
        ctx.fillStyle = 'rgba(14, 165, 233, 0.35)'
        ctx.beginPath()
        ctx.arc(mx, mz, station.kind === 'pond' ? 7.5 : 5.5, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#38bdf8'
        ctx.lineWidth = 1.5
        ctx.stroke()
        ctx.fillStyle = '#bae6fd'
        ctx.beginPath()
        ctx.arc(mx, mz, 2.2, 0, Math.PI * 2)
        ctx.fill()
      }

      // Focos de incêndio com tamanho proporcional ao estrago atual
      let topFire: { sector: string; pct: number; dist: number } | null = null
      let topIntensity = 0

      for (const spot of FIRE_SPOTS) {
        const mx = HALF + spot.position[0] * SCALE
        const mz = HALF + spot.position[2] * SCALE
        const intensity = intensities[spot.id]

        if (intensity > 0.05) {
          const ratio = Math.min(1, intensity / MAX_FIRE_INTENSITY)
          const isCritical = intensity >= 2.0
          const outerR = 4.5 + ratio * 10.5 + pulse * (isCritical ? 3.2 : 1.5)
          const coreR = 2.4 + ratio * 4.2

          ctx.fillStyle = isCritical
            ? `rgba(220, 38, 38, ${0.32 + pulse * 0.25})`
            : `rgba(249, 115, 22, ${0.24 + pulse * 0.2})`
          ctx.beginPath()
          ctx.arc(mx, mz, outerR, 0, Math.PI * 2)
          ctx.fill()

          if (isCritical) {
            ctx.strokeStyle = '#ef4444'
            ctx.lineWidth = 1.2
            ctx.stroke()
          }

          ctx.fillStyle = isCritical ? '#dc2626' : '#f97316'
          ctx.beginPath()
          ctx.arc(mx, mz, coreR, 0, Math.PI * 2)
          ctx.fill()

          ctx.fillStyle = '#fef08a'
          ctx.beginPath()
          ctx.arc(mx, mz, Math.max(1.5, coreR * 0.42), 0, Math.PI * 2)
          ctx.fill()

          if (intensity > topIntensity) {
            topIntensity = intensity
            topFire = {
              sector: spot.sector,
              pct: Math.min(100, Math.round(ratio * 100)),
              dist: Math.round(Math.hypot(spot.position[0] - px, spot.position[2] - pz)),
            }
          }
        } else {
          ctx.fillStyle = 'rgba(34, 197, 94, 0.65)'
          ctx.beginPath()
          ctx.arc(mx, mz, 2.6, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // Seta do brigadista
      const pmx = HALF + px * SCALE
      const pmz = HALF + pz * SCALE
      ctx.save()
      ctx.translate(pmx, pmz)
      ctx.rotate(-yaw)
      ctx.fillStyle = '#facc15'
      ctx.strokeStyle = '#0f172a'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(0, -8)
      ctx.lineTo(5.5, 6)
      ctx.lineTo(0, 3)
      ctx.lineTo(-5.5, 6)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.restore()

      // Atualiza texto de prioridade e água mais próxima sem re-render React
      if (priorityRef.current) {
        priorityRef.current.textContent = topFire
          ? `${topFire.sector} (${topFire.pct}% · ${topFire.dist}m)`
          : 'Floresta salva!'
      }
      if (waterDistRef.current) {
        const nearestWater = WATER_STATIONS.map((w) => ({
          name: w.kind === 'pond' ? 'Lago Oeste' : 'Base',
          dist: Math.round(Math.hypot(w.position[0] - px, w.position[2] - pz)),
        })).sort((a, b) => a.dist - b.dist)[0]
        waterDistRef.current.textContent = `${nearestWater.name} (${nearestWater.dist}m)`
      }
    }

    rafId = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(rafId)
  }, [])

  return (
    <div className="pointer-events-auto w-[238px] overflow-hidden rounded-2xl border-2 border-orange-500/45 bg-slate-950/90 shadow-2xl backdrop-blur-md">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between border-b border-white/10 bg-slate-900/90 px-3 py-1.5">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 animate-pulse rounded-full bg-orange-500" />
          <span className="text-[11px] font-extrabold tracking-wider text-amber-300 uppercase">
            Painel do Fogo
          </span>
        </div>
        <span className="font-mono text-[10px] font-bold text-orange-300">
          {totalFires - extinguished} ativos
        </span>
      </div>

      {/* Radar em tempo real */}
      <div className="flex justify-center bg-[#07140e] p-1.5">
        <canvas ref={canvasRef} width={CANVAS_SIZE} height={CANVAS_SIZE} className="rounded-lg" />
      </div>

      {/* Rodapé de prioridade + água */}
      <div className="space-y-1 border-t border-white/10 bg-slate-950/95 px-2.5 py-2 text-[11px]">
        <div className="flex items-center justify-between gap-1">
          <span className="font-semibold text-red-400">Prioridade:</span>
          <span ref={priorityRef} className="truncate font-mono text-slate-200">
            Calculando...
          </span>
        </div>
        <div className="flex items-center justify-between gap-1">
          <span className="font-semibold text-sky-400">Água:</span>
          <span ref={waterDistRef} className="truncate font-mono text-sky-200">
            --
          </span>
        </div>
      </div>
    </div>
  )
}
