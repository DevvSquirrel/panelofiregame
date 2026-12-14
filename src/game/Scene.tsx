import { Sparkles } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Animals } from '../entities/Animals'
import { Fires } from '../entities/Fires'
import { Player } from '../entities/Player'
import { useGameStore } from '../store/useGameStore'
import { Arena } from './Arena'
import { SkyDome } from './SkyDome'

interface SmokeCloud {
  x: number
  y: number
  z: number
  scale: number
  speed: number
  baseOpacity: number
}

// Gera nuvens de fumaça rasteira na altura do jogador por toda a floresta
function generateLowSmoke(): SmokeCloud[] {
  const clouds: SmokeCloud[] = []
  let seed = 777
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
  for (let i = 0; i < 110; i++) {
    const angle = rand() * Math.PI * 2
    const radius = 2 + Math.sqrt(rand()) * 64
    clouds.push({
      x: Math.cos(angle) * radius,
      y: 1.0 + rand() * 3.6,
      z: Math.sin(angle) * radius,
      scale: 11 + rand() * 14,
      speed: 0.5 + rand() * 0.85,
      baseOpacity: 0.34 + rand() * 0.22,
    })
  }
  return clouds
}

const LOW_SMOKE = generateLowSmoke()
const FOG_SMOKY = new THREE.Color('#6e645b')
const FOG_CLEAR = new THREE.Color('#b8c8be')
const FOG_INFERNO = new THREE.Color('#7a2410')

function DynamicSmokeAtmosphere() {
  const { scene } = useThree()
  const spriteRefs = useRef<(THREE.Sprite | null)[]>([])
  const targetColor = useRef(new THREE.Color())

  // Textura radial macia de fumaça para os sprites rasteiros
  const smokeTexture = useMemo(() => {
    const size = 128
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (ctx) {
      const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2)
      grad.addColorStop(0, 'rgba(205, 195, 185, 0.9)')
      grad.addColorStop(0.45, 'rgba(170, 160, 150, 0.45)')
      grad.addColorStop(1, 'rgba(150, 140, 130, 0)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, size, size)
    }
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [])

  // Aplica FogExp2 bem denso na cena para baixa visibilidade enquanto há incêndios
  useEffect(() => {
    const fog = new THREE.FogExp2('#6e645b', 0.062)
    scene.fog = fog
    return () => {
      scene.fog = null
      smokeTexture.dispose()
    }
  }, [scene, smokeTexture])

  useFrame((_, delta) => {
    const { extinguished, totalFires, phase, gameOverReason } = useGameStore.getState()
    const forestConsumed = phase === 'gameover' && gameOverReason === 'time'
    const smokeRatio = forestConsumed ? 1.35 : Math.max(0, (totalFires - extinguished) / totalFires)

    if (scene.fog instanceof THREE.FogExp2) {
      const targetDensity = forestConsumed
        ? 0.085
        : THREE.MathUtils.lerp(0.003, 0.062, smokeRatio)
      const lerpSpeed = 1 - Math.exp(-2.5 * delta)
      scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, targetDensity, lerpSpeed)
      if (forestConsumed) {
        scene.fog.color.lerp(FOG_INFERNO, lerpSpeed)
      } else {
        targetColor.current.copy(FOG_CLEAR).lerp(FOG_SMOKY, smokeRatio)
        scene.fog.color.lerp(targetColor.current, lerpSpeed)
      }
    }

    // Move a fumaça rasteira na altura do personagem pela floresta
    spriteRefs.current.forEach((sprite, idx) => {
      if (!sprite) return
      const c = LOW_SMOKE[idx]
      sprite.position.x += c.speed * delta
      if (sprite.position.x > 70) sprite.position.x = -70
      sprite.visible = smokeRatio > 0.02
      sprite.material.opacity = c.baseOpacity * smokeRatio
    })
  })

  return (
    <group>
      {LOW_SMOKE.map((cloud, idx) => (
        <sprite
          key={idx}
          ref={(el) => {
            spriteRefs.current[idx] = el
          }}
          position={[cloud.x, cloud.y, cloud.z]}
          scale={[cloud.scale, cloud.scale * 0.55, 1]}
        >
          <spriteMaterial
            map={smokeTexture}
            color="#857a70"
            transparent
            opacity={cloud.baseOpacity}
            depthWrite={false}
          />
        </sprite>
      ))}
    </group>
  )
}

export function Scene() {
  const phase = useGameStore((s) => s.phase)

  return (
    <>
      {/* Céu panorâmico 360° com nuvens pintadas no fundo */}
      <SkyDome />

      {/* Neblina de fumaça (FogExp2) + fumaça rasteira onde o jogador caminha */}
      <DynamicSmokeAtmosphere />

      {/* Iluminação tropical quente + rebote verde da floresta */}
      <hemisphereLight args={['#d8f0ff', '#264222', 0.95]} />
      <directionalLight
        castShadow
        position={[48, 52, -32]}
        intensity={1.9}
        color="#ffe2b8"
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-near={1}
        shadow-camera-far={190}
        shadow-camera-left={-74}
        shadow-camera-right={74}
        shadow-camera-top={74}
        shadow-camera-bottom={-74}
      />

      {/* Brasas e cinzas flutuando pela floresta */}
      <Sparkles
        count={240}
        scale={[130, 18, 130]}
        position={[0, 8, 0]}
        size={4}
        speed={0.75}
        opacity={0.85}
        color="#ff7a1a"
      />

      <Physics gravity={[0, -22, 0]} paused={phase !== 'playing'}>
        <Arena />
        <Player />
        <Fires />
        <Animals />
      </Physics>
    </>
  )
}
