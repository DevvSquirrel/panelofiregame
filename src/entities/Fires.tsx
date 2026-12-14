import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { audio } from '../assets/audio'
import { playerSpray } from '../game/sprayState'
import { getTerrainHeight } from '../game/terrain'
import {
  FIRE_SPOTS,
  MAX_FIRE_INTENSITY,
  getInitialFireIntensity,
  worldTelemetry,
  type FireSpot,
} from '../game/worldData'
import { useGameStore } from '../store/useGameStore'

const SATELLITE_OFFSETS: [number, number][] = [
  [2.0, 1.3],
  [-2.1, 1.1],
  [1.6, -1.9],
  [-1.7, -1.6],
]

function FireHotspot({ spot }: { spot: FireSpot }) {
  const isInitiallyLarge = spot.size === 'large'
  const extinguishedRef = useRef(false)
  const intensityRef = useRef(getInitialFireIntensity(spot))
  const beingSprayedRef = useRef(false)

  const flamesGroupRef = useRef<THREE.Group>(null)
  const satellitesGroupRef = useRef<THREE.Group>(null)
  const outerFlameRef = useRef<THREE.Mesh>(null)
  const midFlameRef = useRef<THREE.Mesh>(null)
  const innerFlameRef = useRef<THREE.Mesh>(null)
  const smokeRefs = useRef<(THREE.Mesh | null)[]>([])

  const extinguishFire = useGameStore((s) => s.extinguishFire)
  const muted = useGameStore((s) => s.muted)
  const phase = useGameStore((s) => s.phase)
  const gameOverReason = useGameStore((s) => s.gameOverReason)

  const baseTerrainY = getTerrainHeight(spot.position[0], spot.position[2])
  const worldY = baseTerrainY + spot.position[1]
  const worldPos: [number, number, number] = [spot.position[0], worldY, spot.position[2]]
  const firePos = useRef(new THREE.Vector3(...worldPos))
  const toFire = useRef(new THREE.Vector3())

  const growthRate = isInitiallyLarge ? 0.036 : 0.028
  const extinguishRate = 0.62
  const smokeCount = isInitiallyLarge ? 7 : 5

  // Calcula a inclinação local do terreno para assentar as lenhas na superfície
  const slopeX =
    (getTerrainHeight(spot.position[0] + 0.6, spot.position[2]) -
      getTerrainHeight(spot.position[0] - 0.6, spot.position[2])) /
    1.2
  const slopeZ =
    (getTerrainHeight(spot.position[0], spot.position[2] + 0.6) -
      getTerrainHeight(spot.position[0], spot.position[2] - 0.6)) /
    1.2
  const pitchZ = spot.position[1] > 0 ? 0 : Math.atan(slopeX)
  const pitchX = spot.position[1] > 0 ? 0 : -Math.atan(slopeZ)

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime + spot.id * 1.7

    if (!extinguishedRef.current && phase === 'playing') {
      const currentIntensity = intensityRef.current
      const sprayRange = 7.4 + currentIntensity * 1.4
      const closeHitRadius = 2.0 + currentIntensity * 0.9

      let hitting = false

      if (playerSpray.active) {
        toFire.current.subVectors(firePos.current, playerSpray.origin)
        const dy = Math.abs(toFire.current.y)
        toFire.current.y = 0
        const dist = toFire.current.length()

        if (dist <= sprayRange && dy <= 4.2) {
          if (dist < closeHitRadius) {
            hitting = true
          } else {
            toFire.current.divideScalar(dist)
            const alignment = toFire.current.dot(playerSpray.direction)
            if (alignment > 0.64) {
              hitting = true
            }
          }
        }
      }

      beingSprayedRef.current = hitting

      if (hitting) {
        intensityRef.current = Math.max(0, intensityRef.current - delta * extinguishRate)
        worldTelemetry.fireIntensities[spot.id] = intensityRef.current

        if (intensityRef.current <= 0) {
          extinguishedRef.current = true
          worldTelemetry.fireIntensities[spot.id] = 0
          extinguishFire(spot.id)
          audio.playExtinguish(muted)
        }
      } else {
        // Crescimento acelera conforme o tempo da partida passa
        const { timeLeft, totalTime } = useGameStore.getState()
        const elapsedRatio = 1 - timeLeft / totalTime
        const timeMultiplier = 1 + elapsedRatio * 1.65
        intensityRef.current = Math.min(
          MAX_FIRE_INTENSITY,
          intensityRef.current + delta * growthRate * timeMultiplier,
        )
        if (intensityRef.current > worldTelemetry.fireMaxIntensities[spot.id]) {
          worldTelemetry.fireMaxIntensities[spot.id] = intensityRef.current
        }
        worldTelemetry.fireIntensities[spot.id] = intensityRef.current
      }
    }

    const forestConsumed = phase === 'gameover' && gameOverReason === 'time'
    const intensity = extinguishedRef.current
      ? 0
      : forestConsumed
        ? MAX_FIRE_INTENSITY * 1.5
        : intensityRef.current

    if (flamesGroupRef.current) {
      flamesGroupRef.current.visible = intensity > 0.01
      const scale = 0.35 + intensity * 0.85
      flamesGroupRef.current.scale.set(
        scale,
        scale * (0.9 + Math.sin(t * 14) * 0.14),
        scale,
      )
    }

    if (satellitesGroupRef.current) {
      const satFactor = THREE.MathUtils.clamp((intensity - 1.1) / 1.0, 0, 1)
      satellitesGroupRef.current.visible = satFactor > 0.02
      const spread = 0.65 + satFactor * 0.6
      satellitesGroupRef.current.scale.set(spread, satFactor * 1.15, spread)
    }

    if (outerFlameRef.current) {
      outerFlameRef.current.rotation.y = t * 1.8
    }
    if (midFlameRef.current) {
      midFlameRef.current.rotation.y = -t * 2.5
      midFlameRef.current.position.y = 0.95 + Math.sin(t * 18) * 0.1
    }
    if (innerFlameRef.current) {
      innerFlameRef.current.position.y = 0.68 + Math.cos(t * 20) * 0.08
    }

    smokeRefs.current.forEach((smoke, i) => {
      if (!smoke) return
      const mat = smoke.material as THREE.MeshStandardMaterial
      if (extinguishedRef.current) {
        smoke.visible = false
        return
      }
      smoke.visible = true
      const cycle = ((t * 0.28 + i / smokeCount) % 1)
      const maxH = 7.5 + intensity * 5.2
      const drift = 0.7 + intensity * 0.6
      smoke.position.set(
        Math.sin(t * 1.1 + i * 1.8) * drift * cycle,
        1.4 + intensity * 0.45 + cycle * maxH,
        Math.cos(t * 1.0 + i * 1.8) * drift * cycle,
      )
      const puffScale = (0.45 + cycle * (1.2 + intensity * 0.75)) * (0.55 + intensity * 0.25)
      smoke.scale.setScalar(puffScale)
      mat.opacity = (1 - cycle) * Math.min(0.75, 0.48 + intensity * 0.1)
      mat.color.set(beingSprayedRef.current ? '#e2e8f0' : '#2b2724')
    })
  })

  return (
    <group position={worldPos}>
      {/* Lenhas em brasa assentadas na inclinação real do terreno */}
      <group rotation={[pitchX, 0, pitchZ]} position={[0, 0.12, 0]}>
        <mesh castShadow rotation={[0, 0.5, Math.PI / 2]}>
          <cylinderGeometry args={[0.16, 0.2, 2.0, 6]} />
          <meshStandardMaterial color="#1c1512" roughness={1} />
        </mesh>
        <mesh castShadow rotation={[0, -0.7, Math.PI / 2]}>
          <cylinderGeometry args={[0.16, 0.2, 2.0, 6]} />
          <meshStandardMaterial color="#1c1512" roughness={1} />
        </mesh>
      </group>

      {/* Chamas 3D principais elevadas acima da superfície do terreno */}
      <group ref={flamesGroupRef} position={[0, 0.15, 0]}>
        <mesh ref={outerFlameRef} position={[0, 1.15, 0]}>
          <coneGeometry args={[1.15, 2.4, 7]} />
          <meshStandardMaterial
            color="#dc2626"
            emissive="#ef4444"
            emissiveIntensity={1.6}
            transparent
            opacity={0.85}
            flatShading
          />
        </mesh>

        <mesh ref={midFlameRef} position={[0, 0.95, 0]}>
          <coneGeometry args={[0.8, 1.9, 6]} />
          <meshStandardMaterial
            color="#f97316"
            emissive="#fb923c"
            emissiveIntensity={1.9}
            transparent
            opacity={0.9}
            flatShading
          />
        </mesh>

        <mesh ref={innerFlameRef} position={[0, 0.68, 0]}>
          <octahedronGeometry args={[0.5, 0]} />
          <meshStandardMaterial
            color="#fef08a"
            emissive="#fde047"
            emissiveIntensity={2.3}
          />
        </mesh>
      </group>

      {/* Chamas satélites ajustadas individualmente à altura exata da colina */}
      <group ref={satellitesGroupRef} visible={false}>
        {SATELLITE_OFFSETS.map(([sx, sz], i) => {
          const satGroundY =
            spot.position[1] > 0
              ? 0
              : getTerrainHeight(spot.position[0] + sx, spot.position[2] + sz) - baseTerrainY
          return (
            <group key={i} position={[sx, satGroundY + 0.12, sz]}>
              <mesh position={[0, 0.95, 0]}>
                <coneGeometry args={[0.9, 2.0, 6]} />
                <meshStandardMaterial
                  color="#dc2626"
                  emissive="#f97316"
                  emissiveIntensity={1.6}
                  transparent
                  opacity={0.85}
                  flatShading
                />
              </mesh>
              <mesh position={[0, 0.58, 0]}>
                <octahedronGeometry args={[0.42, 0]} />
                <meshStandardMaterial
                  color="#fef08a"
                  emissive="#fde047"
                  emissiveIntensity={2.0}
                />
              </mesh>
            </group>
          )
        })}
      </group>

      {/* Coluna de fumaça / vapor */}
      {Array.from({ length: smokeCount }, (_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            smokeRefs.current[i] = el
          }}
        >
          <dodecahedronGeometry args={[0.7, 0]} />
          <meshStandardMaterial
            color="#2b2724"
            transparent
            opacity={0.5}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  )
}

export function Fires() {
  const runId = useGameStore((s) => s.runId)

  return (
    <group key={runId}>
      {FIRE_SPOTS.map((spot) => (
        <FireHotspot key={`${runId}-${spot.id}`} spot={spot} />
      ))}
    </group>
  )
}
