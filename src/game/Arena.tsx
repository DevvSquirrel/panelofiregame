import { useFrame } from '@react-three/fiber'
import { BallCollider, CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { getTerrainHeight } from './terrain'
import { ANIMAL_SPOTS, FIRE_SPOTS, WATER_STATIONS, worldTelemetry, type WaterStation } from './worldData'
import { useGameStore } from '../store/useGameStore'

interface AmazonTreeProps {
  position: [number, number, number]
  scale?: number
  rotationY?: number
  variant: 'samauma' | 'broadleaf' | 'palm' | 'burnt'
  tint?: string
  hasCollider?: boolean
}

function AmazonTerrain() {
  const lastColorUpdateRef = useRef(0)

  const { geometry, baseColors, vertexXZ } = useMemo(() => {
    const geo = new THREE.PlaneGeometry(180, 180, 76, 76)
    geo.rotateX(-Math.PI / 2)

    const pos = geo.attributes.position
    const base = new Float32Array(pos.count * 3)
    const colors = new Float32Array(pos.count * 3)
    const xz = new Float32Array(pos.count * 2)
    const color = new THREE.Color()

    const cValley = new THREE.Color('#233d1d')
    const cMid = new THREE.Color('#305427')
    const cHill = new THREE.Color('#426e34')
    const cTrail = new THREE.Color('#6a5038')

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const y = getTerrainHeight(x, z)
      pos.setY(i, y)
      xz[i * 2] = x
      xz[i * 2 + 1] = z

      const r = Math.hypot(x, z)
      const isTrail =
        (Math.abs(x) < 2.2 && Math.abs(z) < 66) ||
        (Math.abs(z) < 2.2 && Math.abs(x) < 66) ||
        r < 7.2

      if (y < 0) {
        const t = Math.min(1, Math.abs(y) / 2.6)
        color.copy(cMid).lerp(cValley, t)
      } else {
        const t = Math.min(1, y / 2.8)
        color.copy(cMid).lerp(cHill, t)
      }

      if (isTrail) {
        color.lerp(cTrail, 0.85)
      }

      base[i * 3] = color.r
      base[i * 3 + 1] = color.g
      base[i * 3 + 2] = color.b
      colors[i * 3] = color.r
      colors[i * 3 + 1] = color.g
      colors[i * 3 + 2] = color.b
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    return { geometry: geo, baseColors: base, vertexXZ: xz }
  }, [])

  // Atualiza a coloração real da terra conforme o fogo queima e se espalha pelo relevo
  useFrame(() => {
    const now = performance.now()
    if (now - lastColorUpdateRef.current < 180) return
    lastColorUpdateRef.current = now

    const colorAttr = geometry.attributes.color as THREE.BufferAttribute
    const arr = colorAttr.array as Float32Array
    const count = colorAttr.count

    const { phase, gameOverReason } = useGameStore.getState()
    const forestConsumed = phase === 'gameover' && gameOverReason === 'time'

    // Cor de terra carbonizada (cinza/preto) e brasa quente sob o fogo ativo
    const ashR = 0.08
    const ashG = 0.06
    const ashB = 0.05
    const emberR = 0.62
    const emberG = 0.19
    const emberB = 0.04

    for (let i = 0; i < count; i++) {
      if (forestConsumed) {
        // Quando o tempo acaba, toda a floresta fica em brasas e cinzas
        const flicker = ((i % 7) / 7) * 0.45
        arr[i * 3] = ashR + (emberR - ashR) * (0.35 + flicker)
        arr[i * 3 + 1] = ashG + (emberG - ashG) * (0.35 + flicker)
        arr[i * 3 + 2] = ashB + (emberB - ashB) * (0.35 + flicker)
        continue
      }

      let r = baseColors[i * 3]
      let g = baseColors[i * 3 + 1]
      let b = baseColors[i * 3 + 2]

      const x = vertexXZ[i * 2]
      const z = vertexXZ[i * 2 + 1]

      let maxChar = 0
      let maxEmber = 0

      for (let f = 0; f < FIRE_SPOTS.length; f++) {
        const spot = FIRE_SPOTS[f]
        const dx = x - spot.position[0]
        const dz = z - spot.position[2]
        const maxInt = worldTelemetry.fireMaxIntensities[f]
        const burnRadius = 2.4 + maxInt * 2.5

        if (Math.abs(dx) > burnRadius || Math.abs(dz) > burnRadius) continue
        const dist = Math.hypot(dx, dz)
        if (dist >= burnRadius) continue

        // Solo queimado/carbonizado que acompanha o relevo e permanece após apagar
        const charFactor = Math.min(1, (1 - dist / burnRadius) * 1.45)
        if (charFactor > maxChar) maxChar = charFactor

        // Brilho avermelhado/alaranjado na terra enquanto o foco ainda está ativo
        const activeInt = worldTelemetry.fireIntensities[f]
        if (activeInt > 0.05) {
          const emberRadius = 1.4 + activeInt * 1.35
          if (dist < emberRadius) {
            const emberFactor = (1 - dist / emberRadius) * Math.min(1, activeInt * 0.6)
            if (emberFactor > maxEmber) maxEmber = emberFactor
          }
        }
      }

      if (maxChar > 0) {
        r = r + (ashR - r) * maxChar
        g = g + (ashG - g) * maxChar
        b = b + (ashB - b) * maxChar
      }
      if (maxEmber > 0) {
        r = r + (emberR - r) * maxEmber
        g = g + (emberG - g) * maxEmber
        b = b + (emberB - b) * maxEmber
      }

      arr[i * 3] = r
      arr[i * 3 + 1] = g
      arr[i * 3 + 2] = b
    }

    colorAttr.needsUpdate = true
  })

  useEffect(() => {
    return () => {
      geometry.dispose()
    }
  }, [geometry])

  return (
    <>
      {/* Malha física exata do relevo (trimesh) */}
      <RigidBody type="fixed" colliders="trimesh" friction={1}>
        <mesh geometry={geometry} receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.95} flatShading />
        </mesh>
      </RigidBody>

      {/* Piso de segurança bem abaixo caso algo escape */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[180, 2, 180]} position={[0, -14, 0]} />
      </RigidBody>
    </>
  )
}

function AmazonTree({
  position,
  scale = 1,
  rotationY = 0,
  variant,
  tint = '#1f5424',
  hasCollider = true,
}: AmazonTreeProps) {
  const trunkRadius = variant === 'samauma' ? 0.65 : variant === 'palm' ? 0.24 : 0.42

  const visual = (
    <group scale={scale} rotation={[0, rotationY, 0]}>
      {variant === 'samauma' && (
        <>
          <mesh castShadow receiveShadow position={[0, 4.2, 0]}>
            <cylinderGeometry args={[0.42, 0.78, 8.8, 7]} />
            <meshStandardMaterial color="#594230" roughness={0.95} flatShading />
          </mesh>
          {[0, 1.57, 3.14, 4.71].map((a, i) => (
            <mesh
              key={i}
              castShadow
              position={[Math.cos(a) * 0.65, 0.9, Math.sin(a) * 0.65]}
              rotation={[0, -a, 0.45]}
            >
              <boxGeometry args={[0.26, 2.2, 0.75]} />
              <meshStandardMaterial color="#4a3525" roughness={0.95} />
            </mesh>
          ))}
          <mesh castShadow receiveShadow position={[0, 8.6, 0]} scale={[1.7, 0.72, 1.7]}>
            <dodecahedronGeometry args={[2.3, 1]} />
            <meshStandardMaterial color={tint} roughness={0.85} flatShading />
          </mesh>
          <mesh castShadow receiveShadow position={[1.7, 8.0, 1.1]} scale={[1.25, 0.65, 1.25]}>
            <dodecahedronGeometry args={[1.6, 1]} />
            <meshStandardMaterial color="#2a6b2d" roughness={0.85} flatShading />
          </mesh>
          <mesh castShadow receiveShadow position={[-1.6, 8.1, -1.0]} scale={[1.3, 0.65, 1.3]}>
            <dodecahedronGeometry args={[1.65, 1]} />
            <meshStandardMaterial color="#19451d" roughness={0.85} flatShading />
          </mesh>
          <mesh position={[1.4, 5.2, 0.8]}>
            <cylinderGeometry args={[0.03, 0.03, 4.6, 4]} />
            <meshStandardMaterial color="#365c29" roughness={1} />
          </mesh>
          <mesh position={[-1.2, 5.5, -0.9]}>
            <cylinderGeometry args={[0.03, 0.03, 4.2, 4]} />
            <meshStandardMaterial color="#365c29" roughness={1} />
          </mesh>
        </>
      )}

      {variant === 'broadleaf' && (
        <>
          <mesh castShadow receiveShadow position={[0, 2.3, 0]}>
            <cylinderGeometry args={[0.28, 0.46, 5.2, 7]} />
            <meshStandardMaterial color="#523927" roughness={0.95} flatShading />
          </mesh>
          <mesh castShadow receiveShadow position={[0, 5.2, 0]} scale={[1.3, 0.85, 1.3]}>
            <dodecahedronGeometry args={[1.85, 1]} />
            <meshStandardMaterial color={tint} roughness={0.85} flatShading />
          </mesh>
          <mesh castShadow receiveShadow position={[1.15, 4.5, 0.65]} scale={[1.05, 0.78, 1.05]}>
            <dodecahedronGeometry args={[1.35, 1]} />
            <meshStandardMaterial color="#2f7030" roughness={0.85} flatShading />
          </mesh>
          <mesh castShadow receiveShadow position={[-1.05, 4.6, -0.6]} scale={[1.1, 0.8, 1.1]}>
            <dodecahedronGeometry args={[1.3, 1]} />
            <meshStandardMaterial color="#1a471f" roughness={0.85} flatShading />
          </mesh>
        </>
      )}

      {variant === 'palm' && (
        <>
          <mesh castShadow receiveShadow position={[0, 2.1, 0]} rotation={[0.06, 0, 0.04]}>
            <cylinderGeometry args={[0.16, 0.28, 4.8, 6]} />
            <meshStandardMaterial color="#664f3b" roughness={0.95} />
          </mesh>
          <mesh castShadow receiveShadow position={[0.12, 5.3, 0.12]} rotation={[0.08, 0, -0.04]}>
            <cylinderGeometry args={[0.12, 0.16, 2.4, 6]} />
            <meshStandardMaterial color="#5c4735" roughness={0.95} />
          </mesh>
          <group position={[0.18, 6.45, 0.18]}>
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const a = (i / 6) * Math.PI * 2
              return (
                <group key={i} rotation={[0, a, 0]}>
                  <mesh castShadow position={[0, 0.1, 1.15]} rotation={[0.42, 0, 0]}>
                    <boxGeometry args={[0.55, 0.07, 2.35]} />
                    <meshStandardMaterial color="#347a32" roughness={0.8} />
                  </mesh>
                </group>
              )
            })}
          </group>
        </>
      )}

      {variant === 'burnt' && (
        <>
          <mesh castShadow receiveShadow position={[0, 2.3, 0]}>
            <cylinderGeometry args={[0.26, 0.45, 5.2, 7]} />
            <meshStandardMaterial color="#231c19" roughness={0.98} />
          </mesh>
          <mesh castShadow position={[0.6, 3.6, 0.12]} rotation={[0.2, 0, -0.7]}>
            <cylinderGeometry args={[0.06, 0.14, 1.9, 5]} />
            <meshStandardMaterial color="#1a1513" roughness={1} />
          </mesh>
          <mesh castShadow position={[-0.55, 4.1, -0.18]} rotation={[-0.25, 0, 0.65]}>
            <cylinderGeometry args={[0.05, 0.12, 1.7, 5]} />
            <meshStandardMaterial color="#1a1513" roughness={1} />
          </mesh>
          <mesh position={[0, 0.6, 0]}>
            <cylinderGeometry args={[0.42, 0.49, 0.65, 7]} />
            <meshStandardMaterial
              color="#261913"
              emissive="#c2410c"
              emissiveIntensity={0.45}
              roughness={0.9}
            />
          </mesh>
        </>
      )}
    </group>
  )

  if (!hasCollider) {
    return <group position={position}>{visual}</group>
  }

  return (
    <RigidBody type="fixed" position={position} colliders={false}>
      <CylinderCollider
        args={[2.2 * scale, trunkRadius * scale]}
        position={[0, 2.2 * scale, 0]}
      />
      {visual}
    </RigidBody>
  )
}

function FernCluster({
  position,
  scale = 1,
  rotationY = 0,
}: {
  position: [number, number, number]
  scale?: number
  rotationY?: number
}) {
  return (
    <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
      {[0, 1.05, 2.1, 3.15, 4.2, 5.25].map((a, i) => (
        <mesh
          key={i}
          position={[Math.sin(a) * 0.48, 0.34, Math.cos(a) * 0.48]}
          rotation={[0.55, a, 0]}
        >
          <boxGeometry args={[0.32, 0.04, 1.15]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? '#2f7530' : '#3d8a38'}
            roughness={0.85}
          />
        </mesh>
      ))}
    </group>
  )
}

function WaterRefillStation({ station }: { station: WaterStation }) {
  const [x, , z] = station.position
  const y = getTerrainHeight(x, z)

  if (station.kind === 'pond') {
    const pondRadius = station.refillRadius - 1.2
    return (
      <group position={[x, y, z]}>
        <mesh receiveShadow position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[pondRadius + 1.1, 24]} />
          <meshStandardMaterial color="#69533f" roughness={1} />
        </mesh>
        <mesh receiveShadow position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[pondRadius, 24]} />
          <meshStandardMaterial
            color="#0369a1"
            emissive="#0ea5e9"
            emissiveIntensity={0.45}
            roughness={0.16}
            metalness={0.35}
          />
        </mesh>
        {[
          [1.2, 0.08, 0.8],
          [-1.4, 0.08, -0.7],
          [0.4, 0.08, -1.5],
        ].map(([lx, ly, lz], idx) => (
          <mesh key={idx} position={[lx, ly, lz]} rotation={[-Math.PI / 2, 0, idx]}>
            <circleGeometry args={[0.52, 10]} />
            <meshStandardMaterial color="#2e7d32" roughness={0.8} />
          </mesh>
        ))}
        <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[station.refillRadius - 0.25, station.refillRadius, 32]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#38bdf8"
            emissiveIntensity={1.1}
            transparent
            opacity={0.75}
          />
        </mesh>
      </group>
    )
  }

  return (
    <group position={[x, y, z]}>
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[1.2, 1.35]} position={[0, 1.2, 0]} />
        <mesh castShadow receiveShadow position={[0, 0.15, 0]}>
          <cylinderGeometry args={[1.6, 1.7, 0.4, 12]} />
          <meshStandardMaterial color="#475569" roughness={0.9} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 1.35, 0]}>
          <cylinderGeometry args={[1.2, 1.2, 2.1, 16]} />
          <meshStandardMaterial color="#0284c7" roughness={0.35} metalness={0.25} />
        </mesh>
        <mesh position={[0, 1.4, 0]}>
          <cylinderGeometry args={[1.22, 1.22, 0.28, 16]} />
          <meshStandardMaterial color="#e0f2fe" roughness={0.5} />
        </mesh>
        <mesh castShadow position={[0, 2.48, 0]}>
          <cylinderGeometry args={[1.1, 1.25, 0.22, 16]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 3.1, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 1.1, 8]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.7} />
        </mesh>
        <mesh position={[0, 3.7, 0]}>
          <sphereGeometry args={[0.24, 12, 12]} />
          <meshStandardMaterial
            color="#7dd3fc"
            emissive="#38bdf8"
            emissiveIntensity={2}
          />
        </mesh>
      </RigidBody>

      <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[station.refillRadius - 0.22, station.refillRadius, 32]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#38bdf8"
          emissiveIntensity={1.2}
          transparent
          opacity={0.75}
        />
      </mesh>
    </group>
  )
}

function TreeStumpPlatform({
  x,
  z,
  radius = 2.0,
  height = 1.25,
  charred = false,
}: {
  x: number
  z: number
  radius?: number
  height?: number
  charred?: boolean
}) {
  const y = getTerrainHeight(x, z) - 0.2
  return (
    <RigidBody type="fixed" position={[x, y, z]} colliders={false}>
      <CylinderCollider args={[height / 2, radius]} position={[0, height / 2, 0]} />
      <mesh castShadow receiveShadow position={[0, height / 2, 0]}>
        <cylinderGeometry args={[radius, radius * 1.12, height + 0.3, 12]} />
        <meshStandardMaterial color={charred ? '#29201c' : '#5a3b26'} roughness={0.95} flatShading />
      </mesh>
      <mesh receiveShadow position={[0, height + 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[radius * 0.92, 12]} />
        <meshStandardMaterial color={charred ? '#4b3b30' : '#b88d60'} roughness={0.85} />
      </mesh>
    </RigidBody>
  )
}

function Rock({
  x,
  z,
  scale = [1, 1, 1],
  rotation = [0, 0, 0],
}: {
  x: number
  z: number
  scale?: [number, number, number]
  rotation?: [number, number, number]
}) {
  const y = getTerrainHeight(x, z) + scale[1] * 0.35
  return (
    <RigidBody type="fixed" position={[x, y, z]} rotation={rotation} colliders="hull">
      <mesh castShadow receiveShadow scale={scale}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#57534e" roughness={0.92} flatShading />
      </mesh>
    </RigidBody>
  )
}

function Bush({
  position,
  scale = 1,
  scorched = false,
}: {
  position: [number, number, number]
  scale?: number
  scorched?: boolean
}) {
  return (
    <RigidBody type="fixed" position={position} colliders={false}>
      <BallCollider args={[0.72 * scale]} position={[0, 0.45 * scale, 0]} />
      <group scale={scale}>
        <mesh castShadow receiveShadow position={[0, 0.45, 0]}>
          <dodecahedronGeometry args={[0.72, 1]} />
          <meshStandardMaterial
            color={scorched ? '#4d4428' : '#266127'}
            roughness={0.9}
            flatShading
          />
        </mesh>
        <mesh castShadow receiveShadow position={[0.48, 0.32, 0.22]}>
          <dodecahedronGeometry args={[0.5, 1]} />
          <meshStandardMaterial
            color={scorched ? '#5c4a26' : '#357a34'}
            roughness={0.9}
            flatShading
          />
        </mesh>
        <mesh castShadow receiveShadow position={[-0.44, 0.3, -0.18]}>
          <dodecahedronGeometry args={[0.46, 1]} />
          <meshStandardMaterial
            color={scorched ? '#3b3320' : '#1d4c20'}
            roughness={0.9}
            flatShading
          />
        </mesh>
      </group>
    </RigidBody>
  )
}

function FallenLog({
  x,
  z,
  rotationY = 0,
  length = 4.6,
  charred = true,
}: {
  x: number
  z: number
  rotationY?: number
  length?: number
  charred?: boolean
}) {
  const y = getTerrainHeight(x, z) + 0.35
  return (
    <RigidBody type="fixed" position={[x, y, z]} rotation={[0, rotationY, Math.PI / 2]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.44, 0.52, length, 8]} />
        <meshStandardMaterial color={charred ? '#2a211c' : '#543823'} roughness={0.95} flatShading />
      </mesh>
    </RigidBody>
  )
}

function createRng(initialSeed: number) {
  let seed = initialSeed
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

function generateAmazonForest() {
  const trees: AmazonTreeProps[] = []
  const ferns: { position: [number, number, number]; scale: number; rotationY: number }[] = []
  const bushes: { position: [number, number, number]; scale: number; scorched: boolean }[] = []

  const tints = ['#1c4d21', '#235e26', '#2b6e2c', '#18421d', '#317831']
  const rand = createRng(1337)

  for (let i = 0; i < 240; i++) {
    const angle = rand() * Math.PI * 2
    const radius = 10 + Math.sqrt(rand()) * 57
    const x = Math.cos(angle) * radius
    const z = Math.sin(angle) * radius

    if (Math.abs(x) < 4.2 || Math.abs(z) < 4.2) continue

    const nearFire = FIRE_SPOTS.some((f) => {
      const clearance = f.size === 'large' ? 6.2 : 4.2
      return Math.hypot(f.position[0] - x, f.position[2] - z) < clearance
    })
    if (nearFire) continue

    const nearWater = WATER_STATIONS.some(
      (w) => Math.hypot(w.position[0] - x, w.position[2] - z) < w.refillRadius + 2.2,
    )
    if (nearWater) continue

    const nearAnimal = ANIMAL_SPOTS.some(
      (a) => Math.hypot(a.position[0] - x, a.position[2] - z) < 3.2,
    )
    if (nearAnimal) continue

    const tooClose = trees.some(
      (t) => Math.hypot(t.position[0] - x, t.position[2] - z) < 4.1,
    )
    if (tooClose) continue

    const closeToAnyFire = FIRE_SPOTS.some(
      (f) => Math.hypot(f.position[0] - x, f.position[2] - z) < (f.size === 'large' ? 12 : 8.5),
    )

    const r = rand()
    let variant: AmazonTreeProps['variant']
    if (closeToAnyFire && r < 0.52) {
      variant = 'burnt'
    } else if (r < 0.18) {
      variant = 'samauma'
    } else if (r < 0.42) {
      variant = 'palm'
    } else if (r < 0.88) {
      variant = 'broadleaf'
    } else {
      variant = 'burnt'
    }

    const y = getTerrainHeight(x, z) - 0.18
    trees.push({
      position: [x, y, z],
      scale: variant === 'samauma' ? 0.95 + rand() * 0.4 : 0.95 + rand() * 0.55,
      rotationY: rand() * Math.PI * 2,
      variant,
      tint: tints[i % tints.length],
    })
  }

  for (let i = 0; i < 150; i++) {
    const angle = rand() * Math.PI * 2
    const radius = 8 + Math.sqrt(rand()) * 58
    const x = Math.cos(angle) * radius
    const z = Math.sin(angle) * radius
    if (Math.abs(x) < 3.2 || Math.abs(z) < 3.2) continue
    const nearWater = WATER_STATIONS.some(
      (w) => Math.hypot(w.position[0] - x, w.position[2] - z) < w.refillRadius + 0.8,
    )
    if (nearWater) continue
    const nearFire = FIRE_SPOTS.some(
      (f) => Math.hypot(f.position[0] - x, f.position[2] - z) < (f.size === 'large' ? 5.2 : 2.8),
    )
    if (nearFire) continue
    ferns.push({
      position: [x, getTerrainHeight(x, z) - 0.05, z],
      scale: 0.75 + rand() * 0.85,
      rotationY: rand() * Math.PI * 2,
    })
  }

  for (let i = 0; i < 42; i++) {
    const angle = rand() * Math.PI * 2
    const radius = 11 + Math.sqrt(rand()) * 54
    const x = Math.cos(angle) * radius
    const z = Math.sin(angle) * radius
    if (Math.abs(x) < 4.5 || Math.abs(z) < 4.5) continue
    const nearFire = FIRE_SPOTS.some(
      (f) => Math.hypot(f.position[0] - x, f.position[2] - z) < (f.size === 'large' ? 6.5 : 4.2),
    )
    if (nearFire) continue
    const nearWater = WATER_STATIONS.some(
      (w) => Math.hypot(w.position[0] - x, w.position[2] - z) < w.refillRadius + 2.0,
    )
    if (nearWater) continue
    bushes.push({
      position: [x, getTerrainHeight(x, z) - 0.1, z],
      scale: 0.9 + rand() * 0.6,
      scorched: rand() < 0.28,
    })
  }

  return { trees, ferns, bushes }
}

const { trees: INNER_TREES, ferns: FERNS, bushes: BUSHES } = generateAmazonForest()

const RING_TREES: AmazonTreeProps[] = [
  ...Array.from({ length: 88 }, (_, i) => {
    const angle = (i / 88) * Math.PI * 2
    const radius = 69.5 + (i % 3) * 1.8
    const x = Math.cos(angle) * radius
    const z = Math.sin(angle) * radius
    const variant: AmazonTreeProps['variant'] =
      i % 6 === 0 ? 'samauma' : i % 4 === 0 ? 'palm' : 'broadleaf'
    const tints = ['#19451d', '#215725', '#2a692b', '#1d4f22']
    return {
      position: [x, getTerrainHeight(x, z) - 0.2, z] as [number, number, number],
      scale: variant === 'samauma' ? 1.25 : 1.35 + (i % 3) * 0.2,
      rotationY: i * 1.1,
      variant,
      tint: tints[i % tints.length],
      hasCollider: true,
    }
  }),
  ...Array.from({ length: 64 }, (_, i) => {
    const angle = ((i + 0.5) / 64) * Math.PI * 2
    const radius = 78 + (i % 3) * 4.5
    const x = Math.cos(angle) * radius
    const z = Math.sin(angle) * radius
    const variant: AmazonTreeProps['variant'] = i % 3 === 0 ? 'samauma' : 'broadleaf'
    const tints = ['#143818', '#1b471f', '#215424']
    return {
      position: [x, getTerrainHeight(x, z) - 0.2, z] as [number, number, number],
      scale: variant === 'samauma' ? 1.45 : 1.7 + (i % 3) * 0.25,
      rotationY: i * 0.7,
      variant,
      tint: tints[i % tints.length],
      hasCollider: false,
    }
  }),
]

export function Arena() {
  return (
    <group>
      {/* Terreno amazônico ondulado com relevo real */}
      <AmazonTerrain />

      {/* Estações de reabastecimento de água */}
      {WATER_STATIONS.map((station) => (
        <WaterRefillStation key={station.id} station={station} />
      ))}

      {/* Tocos e troncos caídos */}
      <TreeStumpPlatform x={-8} z={5} radius={2.0} height={1.15} charred />
      <TreeStumpPlatform x={20} z={-14} radius={2.2} height={1.25} charred />
      <TreeStumpPlatform x={-22} z={-16} radius={2.1} height={1.25} />
      <TreeStumpPlatform x={26} z={22} radius={2.2} height={1.2} charred />

      <FallenLog x={-7} z={12} rotationY={0.4} />
      <FallenLog x={18} z={11} rotationY={-0.6} />
      <FallenLog x={-18} z={-35} rotationY={0.85} />
      <FallenLog x={30} z={-24} rotationY={-0.3} />
      <FallenLog x={-35} z={24} rotationY={1.1} />
      <FallenLog x={12} z={42} rotationY={0.25} />

      {/* Rochas */}
      <Rock x={9} z={12} scale={[1.2, 0.85, 1.0]} rotation={[0.2, 0.6, 0]} />
      <Rock x={-15} z={-12} scale={[1.4, 1.0, 1.2]} rotation={[0.1, 0.9, 0]} />
      <Rock x={32} z={5} scale={[1.5, 1.1, 1.3]} rotation={[0, 1.2, 0.1]} />
      <Rock x={-42} z={-8} scale={[1.7, 1.2, 1.5]} rotation={[0.2, -0.4, 0]} />
      <Rock x={16} z={-48} scale={[1.6, 1.1, 1.3]} rotation={[0.1, 0.5, 0]} />
      <Rock x={-18} z={40} scale={[1.5, 1.0, 1.3]} rotation={[0, -0.8, 0]} />

      {/* Samambaias do sub-bosque */}
      {FERNS.map((fern, idx) => (
        <FernCluster key={`fern-${idx}`} {...fern} />
      ))}

      {/* Arbustos densos */}
      {BUSHES.map((bush, idx) => (
        <Bush key={`bush-${idx}`} {...bush} />
      ))}

      {/* Árvores amazônicas internas */}
      {INNER_TREES.map((tree, idx) => (
        <AmazonTree key={`inner-${idx}`} {...tree} />
      ))}

      {/* Muralha dupla de selva no horizonte */}
      {RING_TREES.map((tree, idx) => (
        <AmazonTree key={`ring-${idx}`} {...tree} />
      ))}
    </group>
  )
}
