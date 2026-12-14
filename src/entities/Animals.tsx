import { useFrame } from '@react-three/fiber'
import { useRef, useState } from 'react'
import * as THREE from 'three'
import { audio } from '../assets/audio'
import { getTerrainHeight } from '../game/terrain'
import { ANIMAL_SPOTS, FIRE_SPOTS, worldTelemetry, type AnimalSpot } from '../game/worldData'
import { useGameStore } from '../store/useGameStore'

function AnimalModel({
  species,
  wingLeftRef,
  wingRightRef,
  tailRef,
}: {
  species: AnimalSpot['species']
  wingLeftRef: React.RefObject<THREE.Group | null>
  wingRightRef: React.RefObject<THREE.Group | null>
  tailRef: React.RefObject<THREE.Group | null>
}) {
  if (species === 'onca') {
    return (
      <group>
        {/* Corpo dourado da onça-pintada */}
        <mesh castShadow position={[0, 0.55, 0]}>
          <boxGeometry args={[0.52, 0.42, 1.15]} />
          <meshStandardMaterial color="#e09f24" roughness={0.8} />
        </mesh>
        {/* Manchas escuras */}
        {[
          [0.27, 0.62, 0.2],
          [-0.27, 0.58, -0.15],
          [0.27, 0.52, -0.3],
          [-0.27, 0.64, 0.3],
          [0, 0.77, 0.05],
        ].map(([x, y, z], i) => (
          <mesh key={i} position={[x, y, z]}>
            <boxGeometry args={[0.04, 0.1, 0.12]} />
            <meshStandardMaterial color="#1f160f" roughness={0.9} />
          </mesh>
        ))}
        {/* Cabeça + orelhas + focinho */}
        <mesh castShadow position={[0, 0.78, 0.68]}>
          <boxGeometry args={[0.42, 0.36, 0.42]} />
          <meshStandardMaterial color="#e09f24" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.7, 0.9]}>
          <boxGeometry args={[0.24, 0.18, 0.14]} />
          <meshStandardMaterial color="#f5e1b8" roughness={0.8} />
        </mesh>
        <mesh position={[-0.14, 1.0, 0.62]}>
          <boxGeometry args={[0.1, 0.12, 0.08]} />
          <meshStandardMaterial color="#c78414" />
        </mesh>
        <mesh position={[0.14, 1.0, 0.62]}>
          <boxGeometry args={[0.1, 0.12, 0.08]} />
          <meshStandardMaterial color="#c78414" />
        </mesh>
        {/* Olhos */}
        <mesh position={[-0.11, 0.84, 0.9]}>
          <boxGeometry args={[0.06, 0.06, 0.02]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0.11, 0.84, 0.9]}>
          <boxGeometry args={[0.06, 0.06, 0.02]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        {/* Patas */}
        {[
          [-0.18, 0.22, 0.4],
          [0.18, 0.22, 0.4],
          [-0.18, 0.22, -0.4],
          [0.18, 0.22, -0.4],
        ].map(([x, y, z], i) => (
          <mesh key={i} castShadow position={[x, y, z]}>
            <boxGeometry args={[0.14, 0.44, 0.16]} />
            <meshStandardMaterial color="#d4911d" roughness={0.85} />
          </mesh>
        ))}
        {/* Cauda */}
        <group ref={tailRef} position={[0, 0.62, -0.58]}>
          <mesh castShadow position={[0, 0.08, -0.35]} rotation={[0.45, 0, 0]}>
            <cylinderGeometry args={[0.05, 0.07, 0.78, 6]} />
            <meshStandardMaterial color="#c78414" roughness={0.85} />
          </mesh>
        </group>
      </group>
    )
  }

  if (species === 'macaco') {
    return (
      <group>
        {/* Corpo do macaco-prego */}
        <mesh castShadow position={[0, 0.56, 0]}>
          <boxGeometry args={[0.42, 0.52, 0.32]} />
          <meshStandardMaterial color="#6b3a1e" roughness={0.85} />
        </mesh>
        {/* Cabeça + rosto claro */}
        <mesh castShadow position={[0, 0.98, 0.04]}>
          <boxGeometry args={[0.38, 0.36, 0.36]} />
          <meshStandardMaterial color="#6b3a1e" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.94, 0.21]}>
          <boxGeometry args={[0.28, 0.24, 0.08]} />
          <meshStandardMaterial color="#e6be9a" roughness={0.8} />
        </mesh>
        <mesh position={[-0.22, 0.98, 0.04]}>
          <boxGeometry args={[0.08, 0.14, 0.08]} />
          <meshStandardMaterial color="#e6be9a" />
        </mesh>
        <mesh position={[0.22, 0.98, 0.04]}>
          <boxGeometry args={[0.08, 0.14, 0.08]} />
          <meshStandardMaterial color="#e6be9a" />
        </mesh>
        <mesh position={[-0.08, 0.98, 0.26]}>
          <boxGeometry args={[0.05, 0.05, 0.02]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0.08, 0.98, 0.26]}>
          <boxGeometry args={[0.05, 0.05, 0.02]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        {/* Braços (acenam ao comemorar!) */}
        <group ref={wingLeftRef} position={[-0.28, 0.74, 0]}>
          <mesh castShadow position={[0, -0.18, 0]}>
            <boxGeometry args={[0.13, 0.42, 0.13]} />
            <meshStandardMaterial color="#572e17" roughness={0.85} />
          </mesh>
        </group>
        <group ref={wingRightRef} position={[0.28, 0.74, 0]}>
          <mesh castShadow position={[0, -0.18, 0]}>
            <boxGeometry args={[0.13, 0.42, 0.13]} />
            <meshStandardMaterial color="#572e17" roughness={0.85} />
          </mesh>
        </group>
        {/* Pernas */}
        <mesh castShadow position={[-0.12, 0.18, 0]}>
          <boxGeometry args={[0.14, 0.36, 0.15]} />
          <meshStandardMaterial color="#572e17" />
        </mesh>
        <mesh castShadow position={[0.12, 0.18, 0]}>
          <boxGeometry args={[0.14, 0.36, 0.15]} />
          <meshStandardMaterial color="#572e17" />
        </mesh>
        {/* Cauda longa */}
        <group ref={tailRef} position={[0, 0.42, -0.18]}>
          <mesh castShadow position={[0, 0.2, -0.25]} rotation={[0.7, 0, 0]}>
            <cylinderGeometry args={[0.04, 0.05, 0.65, 6]} />
            <meshStandardMaterial color="#572e17" />
          </mesh>
        </group>
      </group>
    )
  }

  if (species === 'tucano' || species === 'arara') {
    const isTucano = species === 'tucano'
    const bodyColor = isTucano ? '#18181b' : '#1d4ed8'
    const chestColor = isTucano ? '#facc15' : '#fde047'
    const wingColor = isTucano ? '#27272a' : '#2563eb'
    const beakColor = isTucano ? '#f97316' : '#334155'

    return (
      <group>
        {/* Tronquinho onde a ave pousa */}
        <mesh castShadow position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.22, 0.28, 0.5, 8]} />
          <meshStandardMaterial color="#593c26" roughness={0.95} />
        </mesh>
        {/* Corpo da ave */}
        <mesh castShadow position={[0, 0.78, 0]}>
          <boxGeometry args={[0.38, 0.52, 0.4]} />
          <meshStandardMaterial color={bodyColor} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.82, 0.21]}>
          <boxGeometry args={[0.28, 0.34, 0.04]} />
          <meshStandardMaterial color={chestColor} roughness={0.7} />
        </mesh>
        {/* Cabeça + bico grande */}
        <mesh castShadow position={[0, 1.15, 0.06]}>
          <boxGeometry args={[0.3, 0.28, 0.3]} />
          <meshStandardMaterial color={bodyColor} roughness={0.7} />
        </mesh>
        <mesh castShadow position={[0, 1.13, isTucano ? 0.42 : 0.3]}>
          <boxGeometry args={[0.14, 0.16, isTucano ? 0.5 : 0.24]} />
          <meshStandardMaterial color={beakColor} roughness={0.45} />
        </mesh>
        {/* Asas (batem felizes!) */}
        <group ref={wingLeftRef} position={[-0.22, 0.88, 0]}>
          <mesh castShadow position={[-0.08, -0.1, 0]}>
            <boxGeometry args={[0.12, 0.38, 0.36]} />
            <meshStandardMaterial color={wingColor} roughness={0.7} />
          </mesh>
        </group>
        <group ref={wingRightRef} position={[0.22, 0.88, 0]}>
          <mesh castShadow position={[0.08, -0.1, 0]}>
            <boxGeometry args={[0.12, 0.38, 0.36]} />
            <meshStandardMaterial color={wingColor} roughness={0.7} />
          </mesh>
        </group>
        {/* Cauda */}
        <group ref={tailRef} position={[0, 0.62, -0.22]}>
          <mesh castShadow position={[0, -0.12, -0.22]} rotation={[-0.5, 0, 0]}>
            <boxGeometry args={[0.2, 0.06, 0.5]} />
            <meshStandardMaterial color={isTucano ? '#18181b' : '#1e40af'} />
          </mesh>
        </group>
      </group>
    )
  }

  // Capivara fofa
  return (
    <group>
      <mesh castShadow position={[0, 0.46, 0]}>
        <boxGeometry args={[0.62, 0.52, 1.05]} />
        <meshStandardMaterial color="#855b3c" roughness={0.9} />
      </mesh>
      <mesh castShadow position={[0, 0.62, 0.62]}>
        <boxGeometry args={[0.42, 0.38, 0.48]} />
        <meshStandardMaterial color="#785134" roughness={0.9} />
      </mesh>
      <mesh position={[-0.17, 0.84, 0.48]}>
        <boxGeometry args={[0.09, 0.1, 0.08]} />
        <meshStandardMaterial color="#5e3e27" />
      </mesh>
      <mesh position={[0.17, 0.84, 0.48]}>
        <boxGeometry args={[0.09, 0.1, 0.08]} />
        <meshStandardMaterial color="#5e3e27" />
      </mesh>
      <mesh position={[-0.15, 0.68, 0.87]}>
        <boxGeometry args={[0.06, 0.06, 0.02]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0.15, 0.68, 0.87]}>
        <boxGeometry args={[0.06, 0.06, 0.02]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      {[
        [-0.2, 0.14, 0.34],
        [0.2, 0.14, 0.34],
        [-0.2, 0.14, -0.34],
        [0.2, 0.14, -0.34],
      ].map(([x, y, z], i) => (
        <mesh key={i} castShadow position={[x, y, z]}>
          <boxGeometry args={[0.16, 0.28, 0.16]} />
          <meshStandardMaterial color="#63422a" />
        </mesh>
      ))}
    </group>
  )
}

function AmazonAnimal({ spot }: { spot: AnimalSpot }) {
  const [saved, setSaved] = useState(false)
  const savedRef = useRef(false)
  const groupRef = useRef<THREE.Group>(null)
  const bodyRef = useRef<THREE.Group>(null)
  const wingLeftRef = useRef<THREE.Group>(null)
  const wingRightRef = useRef<THREE.Group>(null)
  const tailRef = useRef<THREE.Group>(null)
  const badgeRef = useRef<THREE.Mesh>(null)

  const notifyAnimalSaved = useGameStore((s) => s.notifyAnimalSaved)
  const muted = useGameStore((s) => s.muted)

  const groundY = getTerrainHeight(spot.position[0], spot.position[2])
  const linkedFire = FIRE_SPOTS[spot.fireId]

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime + spot.fireId * 1.3
    const fireAlive = worldTelemetry.fireIntensities[spot.fireId] > 0.05

    if (!fireAlive && !savedRef.current) {
      savedRef.current = true
      setSaved(true)
      notifyAnimalSaved(spot.thankMessage)
      audio.playAnimalSaved(muted)
    }

    if (groupRef.current) {
      // Enquanto o fogo queima, olha assustado para o fogo; quando salvo, vira para o brigadista!
      const targetX = savedRef.current ? worldTelemetry.playerX : linkedFire.position[0]
      const targetZ = savedRef.current ? worldTelemetry.playerZ : linkedFire.position[2]
      const desiredAngle = Math.atan2(targetX - spot.position[0], targetZ - spot.position[2])

      let diff = desiredAngle - groupRef.current.rotation.y
      while (diff > Math.PI) diff -= Math.PI * 2
      while (diff < -Math.PI) diff += Math.PI * 2
      groupRef.current.rotation.y += diff * Math.min(1, delta * 7)
    }

    if (bodyRef.current) {
      if (savedRef.current) {
        // Pulos de alegria agradecendo o brigadista!
        bodyRef.current.position.y = Math.abs(Math.sin(t * 7.5)) * 0.45
        bodyRef.current.rotation.z = Math.sin(t * 7.5) * 0.1
      } else {
        // Tremor nervoso perto do fogo
        bodyRef.current.position.y = 0
        bodyRef.current.rotation.z = Math.sin(t * 18) * 0.045
      }
    }

    // Braços do macaco acenando / asas das aves batendo
    if (wingLeftRef.current && wingRightRef.current) {
      if (savedRef.current) {
        if (spot.species === 'macaco') {
          wingLeftRef.current.rotation.x = -2.4 + Math.sin(t * 14) * 0.35
          wingRightRef.current.rotation.x = -2.4 - Math.sin(t * 14) * 0.35
        } else {
          wingLeftRef.current.rotation.z = -0.8 + Math.sin(t * 16) * 0.65
          wingRightRef.current.rotation.z = 0.8 - Math.sin(t * 16) * 0.65
        }
      } else {
        wingLeftRef.current.rotation.x = 0
        wingRightRef.current.rotation.x = 0
        wingLeftRef.current.rotation.z = 0
        wingRightRef.current.rotation.z = 0
      }
    }

    if (tailRef.current) {
      tailRef.current.rotation.y = Math.sin(t * (savedRef.current ? 12 : 4)) * 0.35
    }

    if (badgeRef.current) {
      badgeRef.current.rotation.y = t * 2.5
      badgeRef.current.position.y = 1.85 + Math.sin(t * 4) * 0.14
    }
  })

  return (
    <group ref={groupRef} position={[spot.position[0], groundY, spot.position[2]]}>
      <group ref={bodyRef}>
        <AnimalModel
          species={spot.species}
          wingLeftRef={wingLeftRef}
          wingRightRef={wingRightRef}
          tailRef={tailRef}
        />
      </group>

      {/* Indicador flutuante: laranja de alerta enquanto em perigo -> verde/dourado feliz quando salvo */}
      <mesh ref={badgeRef} position={[0, 1.85, 0]}>
        <octahedronGeometry args={[saved ? 0.22 : 0.16, 0]} />
        <meshStandardMaterial
          color={saved ? '#4ade80' : '#fb923c'}
          emissive={saved ? '#22c55e' : '#ea580c'}
          emissiveIntensity={1.6}
        />
      </mesh>
    </group>
  )
}

export function Animals() {
  const runId = useGameStore((s) => s.runId)

  return (
    <group key={runId}>
      {ANIMAL_SPOTS.map((spot) => (
        <AmazonAnimal key={`${runId}-${spot.id}`} spot={spot} />
      ))}
    </group>
  )
}
