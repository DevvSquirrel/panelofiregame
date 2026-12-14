import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

/**
 * Skybox panorâmico 360° com pintura de céu azul tropical, sol suave e nuvens no horizonte.
 */
export function SkyDome() {
  const texture = useMemo(() => {
    const w = 2048
    const h = 1024
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')

    if (ctx) {
      // Gradiente vertical do céu (zênite azul profundo -> azul claro -> horizonte quente)
      const grad = ctx.createLinearGradient(0, 0, 0, h)
      grad.addColorStop(0.0, '#1e5aa8')
      grad.addColorStop(0.24, '#3b82c4')
      grad.addColorStop(0.42, '#7ec0e6')
      grad.addColorStop(0.5, '#dbeeff')
      grad.addColorStop(0.54, '#f6dfb8')
      grad.addColorStop(0.62, '#c8b89b')
      grad.addColorStop(1.0, '#2d4428')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, w, h)

      // Halo solar suave no horizonte
      const sunX = w * 0.68
      const sunY = h * 0.42
      const sunGrad = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 260)
      sunGrad.addColorStop(0, 'rgba(255, 252, 230, 0.95)')
      sunGrad.addColorStop(0.18, 'rgba(255, 235, 180, 0.65)')
      sunGrad.addColorStop(0.5, 'rgba(255, 200, 130, 0.2)')
      sunGrad.addColorStop(1, 'rgba(255, 200, 130, 0)')
      ctx.fillStyle = sunGrad
      ctx.fillRect(0, 0, w, h)

      // Nuvens estilizadas pintadas em camadas por todo o 360°
      let seed = 90210
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296
        return seed / 4294967296
      }

      const drawCloudPuff = (cx: number, cy: number, rx: number, ry: number, alpha: number) => {
        const g = ctx.createRadialGradient(cx, cy - ry * 0.25, rx * 0.1, cx, cy, rx)
        g.addColorStop(0, `rgba(255, 255, 255, ${alpha})`)
        g.addColorStop(0.6, `rgba(244, 248, 255, ${alpha * 0.72})`)
        g.addColorStop(1, 'rgba(220, 232, 245, 0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
        ctx.fill()
      }

      // Camada de nuvens altas e médias
      for (let i = 0; i < 42; i++) {
        const baseX = rand() * w
        const baseY = h * (0.24 + rand() * 0.22)
        const cloudScale = 0.7 + rand() * 1.15
        const puffs = 4 + Math.floor(rand() * 4)

        for (let p = 0; p < puffs; p++) {
          const ox = (p - puffs / 2) * 34 * cloudScale + (rand() - 0.5) * 18
          const oy = (rand() - 0.5) * 18 * cloudScale
          const rx = (42 + rand() * 34) * cloudScale
          const ry = (20 + rand() * 16) * cloudScale
          const alpha = 0.45 + rand() * 0.35

          // Desenha com wrap horizontal para não ter emenda no 360°
          drawCloudPuff(baseX + ox, baseY + oy, rx, ry, alpha)
          if (baseX + ox - rx < 0) drawCloudPuff(baseX + ox + w, baseY + oy, rx, ry, alpha)
          if (baseX + ox + rx > w) drawCloudPuff(baseX + ox - w, baseY + oy, rx, ry, alpha)
        }
      }

      // Faixa suave de nuvens distantes junto ao horizonte
      for (let i = 0; i < 36; i++) {
        const bx = rand() * w
        const by = h * (0.45 + rand() * 0.05)
        const rx = 70 + rand() * 90
        const ry = 14 + rand() * 14
        drawCloudPuff(bx, by, rx, ry, 0.42)
        if (bx - rx < 0) drawCloudPuff(bx + w, by, rx, ry, 0.42)
        if (bx + rx > w) drawCloudPuff(bx - w, by, rx, ry, 0.42)
      }
    }

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.ClampToEdgeWrapping
    return tex
  }, [])

  useEffect(() => {
    return () => {
      texture.dispose()
    }
  }, [texture])

  return (
    <mesh scale={[-1, 1, 1]}>
      <sphereGeometry args={[210, 48, 32]} />
      <meshBasicMaterial map={texture} side={THREE.BackSide} fog={false} depthWrite={false} />
    </mesh>
  )
}
