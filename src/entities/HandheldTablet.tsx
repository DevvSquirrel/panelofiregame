import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import {
  FIRE_SPOTS,
  MAX_FIRE_INTENSITY,
  MAX_FOREST_RADIUS,
  WATER_STATIONS,
  worldTelemetry,
} from '../game/worldData'
import { useGameStore } from '../store/useGameStore'

const CANVAS_W = 512
const CANVAS_H = 384

export function HandheldTablet() {
  const groupRef = useRef<THREE.Group>(null)
  const animProgressRef = useRef(0)
  const lastDrawRef = useRef(0)

  const { canvas, texture } = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = CANVAS_W
    c.height = CANVAS_H
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.minFilter = THREE.LinearFilter
    tex.magFilter = THREE.LinearFilter
    return { canvas: c, texture: tex }
  }, [])

  useEffect(() => {
    return () => {
      texture.dispose()
    }
  }, [texture])

  useFrame((state, delta) => {
    const store = useGameStore.getState()
    const open = store.phase === 'playing' && store.tabletOpen
    const target = open ? 1 : 0
    animProgressRef.current = THREE.MathUtils.lerp(
      animProgressRef.current,
      target,
      1 - Math.exp(-12 * delta),
    )

    const p = animProgressRef.current
    if (groupRef.current) {
      groupRef.current.visible = p > 0.02
      // Animação suave tirando/guardando o tablet na mão (afastado do ombro para não tampar a tela)
      groupRef.current.position.set(
        THREE.MathUtils.lerp(-0.42, -0.78, p),
        THREE.MathUtils.lerp(0.85, 1.32, p),
        THREE.MathUtils.lerp(0.2, 0.68, p),
      )
      groupRef.current.rotation.set(
        THREE.MathUtils.lerp(0.8, -0.08, p),
        Math.PI + THREE.MathUtils.lerp(0.4, 0.12, p),
        0,
      )
      const s = 0.25 + p * 0.75
      groupRef.current.scale.setScalar(s)
    }

    if (!open) return

    const now = performance.now()
    if (now - lastDrawRef.current < 55) return
    lastDrawRef.current = now

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const px = worldTelemetry.playerX
    const pz = worldTelemetry.playerZ
    const yaw = worldTelemetry.playerYaw
    const intensities = worldTelemetry.fireIntensities
    const pulse = 0.65 + Math.sin(state.clock.elapsedTime * 6) * 0.35

    // Fundo do sistema
    ctx.fillStyle = '#07120e'
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

    // Cabeçalho "PAINEL DO FOGO"
    ctx.fillStyle = '#0f221b'
    ctx.fillRect(0, 0, CANVAS_W, 50)
    ctx.fillStyle = '#f97316'
    ctx.beginPath()
    ctx.arc(24, 25, 7, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#fef08a'
    ctx.font = 'bold 21px sans-serif'
    ctx.fillText('PAINEL DO FOGO', 42, 32)

    ctx.fillStyle = '#94a3b8'
    ctx.font = 'bold 13px monospace'
    ctx.textAlign = 'right'
    const mins = Math.floor(Math.max(0, Math.ceil(store.timeLeft)) / 60)
    const secs = Math.max(0, Math.ceil(store.timeLeft)) % 60
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
    ctx.fillText(
      `TEMPO ${timeStr} | ÁGUA ${Math.round(store.water)}L`,
      CANVAS_W - 16,
      30,
    )
    ctx.textAlign = 'left'

    // Linha divisória
    ctx.strokeStyle = '#1e3a2f'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, 50)
    ctx.lineTo(CANVAS_W, 50)
    ctx.stroke()

    // Radar circular à esquerda
    const cx = 166
    const cy = 216
    const radarR = 136
    const scale = (radarR - 10) / (MAX_FOREST_RADIUS + 4)

    ctx.fillStyle = '#0d2016'
    ctx.beginPath()
    ctx.arc(cx, cy, radarR, 0, Math.PI * 2)
    ctx.fill()

    ctx.strokeStyle = 'rgba(34, 197, 94, 0.45)'
    ctx.lineWidth = 2
    ctx.stroke()

    // Anéis internos
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.16)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(cx, cy, radarR * 0.66, 0, Math.PI * 2)
    ctx.arc(cx, cy, radarR * 0.33, 0, Math.PI * 2)
    ctx.stroke()

    // Trilhas principais
    ctx.strokeStyle = 'rgba(146, 114, 84, 0.55)'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(cx, cy - radarR + 6)
    ctx.lineTo(cx, cy + radarR - 6)
    ctx.moveTo(cx - radarR + 6, cy)
    ctx.lineTo(cx + radarR - 6, cy)
    ctx.stroke()

    // Pontos cardeais
    ctx.fillStyle = '#94a3b8'
    ctx.font = 'bold 13px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('N', cx, cy - radarR - 5)
    ctx.fillText('S', cx, cy + radarR + 15)
    ctx.fillText('O', cx - radarR - 12, cy + 5)
    ctx.fillText('L', cx + radarR + 12, cy + 5)
    ctx.textAlign = 'left'

    // Estações de água
    for (const station of WATER_STATIONS) {
      const mx = cx + station.position[0] * scale
      const mz = cy + station.position[2] * scale
      ctx.fillStyle = 'rgba(14, 165, 233, 0.35)'
      ctx.beginPath()
      ctx.arc(mx, mz, station.kind === 'pond' ? 10 : 7, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#38bdf8'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.fillStyle = '#bae6fd'
      ctx.beginPath()
      ctx.arc(mx, mz, 3, 0, Math.PI * 2)
      ctx.fill()
    }

    // Focos de incêndio (tamanho no radar mostra o estrago atual em tempo real)
    for (const spot of FIRE_SPOTS) {
      const mx = cx + spot.position[0] * scale
      const mz = cy + spot.position[2] * scale
      const intensity = intensities[spot.id]
      if (intensity > 0.05) {
        const ratio = Math.min(1, intensity / MAX_FIRE_INTENSITY)
        const isCritical = intensity >= 2.0
        const outerR = 6 + ratio * 16 + pulse * (isCritical ? 4.5 : 2.2)
        const coreR = 3.2 + ratio * 5.8

        // Mancha de área afetada crescendo no mapa
        ctx.fillStyle = isCritical
          ? `rgba(220, 38, 38, ${0.32 + pulse * 0.25})`
          : `rgba(249, 115, 22, ${0.24 + pulse * 0.2})`
        ctx.beginPath()
        ctx.arc(mx, mz, outerR, 0, Math.PI * 2)
        ctx.fill()

        if (isCritical) {
          ctx.strokeStyle = '#ef4444'
          ctx.lineWidth = 1.5
          ctx.stroke()
        }

        ctx.fillStyle = isCritical ? '#dc2626' : '#f97316'
        ctx.beginPath()
        ctx.arc(mx, mz, coreR, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = '#fef08a'
        ctx.beginPath()
        ctx.arc(mx, mz, Math.max(2, coreR * 0.45), 0, Math.PI * 2)
        ctx.fill()
      } else {
        ctx.fillStyle = 'rgba(34, 197, 94, 0.65)'
        ctx.beginPath()
        ctx.arc(mx, mz, 3.5, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    // Seta do brigadista
    const pmx = cx + px * scale
    const pmz = cy + pz * scale
    ctx.save()
    ctx.translate(pmx, pmz)
    ctx.rotate(-yaw)
    ctx.fillStyle = '#facc15'
    ctx.strokeStyle = '#0f172a'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, -11)
    ctx.lineTo(7, 8)
    ctx.lineTo(0, 4)
    ctx.lineTo(-7, 8)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()

    // Painel direito: telemetria e prioridades por tamanho do estrago
    const rx = 322
    const activeList = FIRE_SPOTS.filter((f) => intensities[f.id] > 0.05)
      .map((f) => ({
        ...f,
        intensity: intensities[f.id],
        damagePct: Math.min(100, Math.round((intensities[f.id] / MAX_FIRE_INTENSITY) * 100)),
        dist: Math.round(Math.hypot(f.position[0] - px, f.position[2] - pz)),
      }))
      .sort((a, b) => b.intensity - a.intensity || a.dist - b.dist)

    const nearestWater = WATER_STATIONS.map((w) => ({
      ...w,
      dist: Math.round(Math.hypot(w.position[0] - px, w.position[2] - pz)),
    })).sort((a, b) => a.dist - b.dist)[0]

    // Cartão de água mais próxima
    ctx.fillStyle = 'rgba(14, 165, 233, 0.16)'
    ctx.fillRect(rx, 66, 174, 54)
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)'
    ctx.lineWidth = 1.5
    ctx.strokeRect(rx, 66, 174, 54)

    ctx.fillStyle = '#7dd3fc'
    ctx.font = 'bold 11px sans-serif'
    ctx.fillText('ÁGUA MAIS PRÓXIMA', rx + 10, 82)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 12px sans-serif'
    ctx.fillText(nearestWater.name, rx + 10, 99)
    ctx.fillStyle = '#38bdf8'
    ctx.font = 'bold 12px monospace'
    ctx.fillText(`${nearestWater.dist}m`, rx + 10, 114)

    // Lista ordenada por prioridade (maior estrago primeiro)
    ctx.fillStyle = '#fca5a5'
    ctx.font = 'bold 11px sans-serif'
    ctx.fillText('PRIORIDADE (ESTRAGO)', rx, 142)

    if (activeList.length === 0) {
      ctx.fillStyle = '#4ade80'
      ctx.font = 'bold 14px sans-serif'
      ctx.fillText('Floresta salva!', rx, 172)
    } else {
      activeList.slice(0, 5).forEach((spot, i) => {
        const y = 150 + i * 38
        const isCritical = spot.intensity >= 2.0
        const isHigh = spot.intensity >= 1.4
        const barColor = isCritical ? '#ef4444' : isHigh ? '#f97316' : '#facc15'

        ctx.fillStyle = isCritical ? '#2d1110' : '#112119'
        ctx.fillRect(rx, y, 174, 33)

        ctx.fillStyle = isCritical ? '#fecaca' : '#e2e8f0'
        ctx.font = isCritical ? 'bold 11px sans-serif' : '11px sans-serif'
        ctx.fillText(spot.sector, rx + 7, y + 14)

        ctx.fillStyle = barColor
        ctx.font = 'bold 11px monospace'
        ctx.textAlign = 'right'
        ctx.fillText(`${spot.damagePct}% · ${spot.dist}m`, rx + 167, y + 14)
        ctx.textAlign = 'left'

        // Barra de nível de estrago do foco
        ctx.fillStyle = '#1e293b'
        ctx.fillRect(rx + 7, y + 21, 160, 6)
        ctx.fillStyle = barColor
        ctx.fillRect(rx + 7, y + 21, Math.round(160 * (spot.damagePct / 100)), 6)
      })
    }

    // Legenda inferior
    ctx.fillStyle = '#94a3b8'
    ctx.font = '11px sans-serif'
    ctx.fillText('● Você   ● Fogo   ● Água   [TAB] Guardar', rx - 22, 366)

    texture.needsUpdate = true
  })

  return (
    <group ref={groupRef} visible={false}>
      {/* Carcaça resistente do tablet */}
      <mesh castShadow>
        <boxGeometry args={[0.92, 0.68, 0.045]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.35} />
      </mesh>
      {/* Borda emborrachada laranja de brigadista */}
      <mesh position={[0, 0, -0.005]}>
        <boxGeometry args={[0.96, 0.72, 0.032]} />
        <meshStandardMaterial color="#c2410c" roughness={0.85} />
      </mesh>
      {/* Tela luminosa do Painel do Fogo */}
      <mesh position={[0, 0, 0.025]}>
        <planeGeometry args={[0.85, 0.62]} />
        <meshStandardMaterial
          map={texture}
          emissiveMap={texture}
          emissive="#ffffff"
          emissiveIntensity={1.05}
          roughness={0.25}
        />
      </mesh>
    </group>
  )
}
