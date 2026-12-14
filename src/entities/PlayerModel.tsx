import { useFrame } from '@react-three/fiber'
import { useRef, type MutableRefObject } from 'react'
import * as THREE from 'three'
import { HandheldTablet } from './HandheldTablet'

export interface PlayerAnimState {
  speed: number
  vy: number
  isGrounded: boolean
  facingAngle: number
  isSpraying: boolean
  tabletOpen: boolean
}

interface PlayerModelProps {
  animRef: MutableRefObject<PlayerAnimState>
}

const DROPLET_OFFSETS = [0.7, 1.5, 2.3, 3.1, 4.0, 4.9, 5.8]

export function PlayerModel({ animRef }: PlayerModelProps) {
  const rootRef = useRef<THREE.Group>(null)
  const bodyRef = useRef<THREE.Group>(null)
  const headRef = useRef<THREE.Group>(null)
  const leftArmRef = useRef<THREE.Group>(null)
  const rightArmRef = useRef<THREE.Group>(null)
  const leftLegRef = useRef<THREE.Group>(null)
  const rightLegRef = useRef<THREE.Group>(null)
  const sprayGroupRef = useRef<THREE.Group>(null)
  const dropletRefs = useRef<(THREE.Mesh | null)[]>([])

  const walkCycleRef = useRef(0)
  const currentAngleRef = useRef(Math.PI)

  useFrame((state, delta) => {
    const { speed, vy, isGrounded, facingAngle, isSpraying, tabletOpen } = animRef.current
    const smooth = 1 - Math.exp(-12 * delta)

    // Rotação suave para a direção do movimento (menor arco)
    let diff = facingAngle - currentAngleRef.current
    while (diff > Math.PI) diff -= Math.PI * 2
    while (diff < -Math.PI) diff += Math.PI * 2
    currentAngleRef.current += diff * smooth

    if (rootRef.current) {
      rootRef.current.rotation.y = currentAngleRef.current
    }

    const isMoving = speed > 0.2
    const speedFactor = Math.min(speed / 7.5, 1.2)

    if (isMoving && isGrounded) {
      walkCycleRef.current += delta * 11 * speedFactor
    }

    const cycle = walkCycleRef.current
    const t = state.clock.elapsedTime

    let targetLeftLeg = 0
    let targetRightLeg = 0
    let targetLeftArm = 0
    let targetRightArm = 0
    let targetBodyY = 0
    let targetBodyTilt = 0
    let targetHeadBob = 0

    if (!isGrounded) {
      const jumpFactor = THREE.MathUtils.clamp(vy / 9, -1, 1)
      targetLeftLeg = -0.55 + jumpFactor * 0.2
      targetRightLeg = 0.45 - jumpFactor * 0.15
      targetLeftArm = -0.8 - jumpFactor * 0.35
      targetRightArm = -0.8 - jumpFactor * 0.35
      targetBodyTilt = 0.08
    } else if (isMoving) {
      const swing = Math.sin(cycle) * 0.85 * speedFactor
      targetLeftLeg = swing
      targetRightLeg = -swing
      targetLeftArm = -swing * 0.8
      targetRightArm = swing * 0.8
      targetBodyY = Math.abs(Math.cos(cycle)) * 0.09 * speedFactor
      targetBodyTilt = 0.12 * speedFactor
      targetHeadBob = Math.sin(cycle * 2) * 0.04
    } else {
      targetBodyY = Math.sin(t * 2.6) * 0.025
      targetLeftArm = Math.sin(t * 2.6) * 0.05
      targetRightArm = -Math.sin(t * 2.6) * 0.05
      targetHeadBob = Math.sin(t * 1.8) * 0.02
    }

    // Ao disparar água, ergue o braço direito segurando a mangueira para frente
    if (isSpraying) {
      targetRightArm = -1.45
    }

    // Ao consultar o Painel do Fogo, ergue o braço esquerdo segurando o tablet e inclina a cabeça
    let targetHeadYaw = 0
    if (tabletOpen) {
      targetLeftArm = -1.35
      targetHeadBob = 0.24
      targetHeadYaw = -0.22
    }

    const lerpRate = 1 - Math.exp(-16 * delta)

    if (leftLegRef.current) {
      leftLegRef.current.rotation.x = THREE.MathUtils.lerp(
        leftLegRef.current.rotation.x,
        targetLeftLeg,
        lerpRate,
      )
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(
        rightLegRef.current.rotation.x,
        targetRightLeg,
        lerpRate,
      )
    }
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(
        leftArmRef.current.rotation.x,
        targetLeftArm,
        lerpRate,
      )
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(
        rightArmRef.current.rotation.x,
        targetRightArm,
        lerpRate,
      )
    }
    if (bodyRef.current) {
      bodyRef.current.position.y = THREE.MathUtils.lerp(
        bodyRef.current.position.y,
        targetBodyY,
        lerpRate,
      )
      bodyRef.current.rotation.x = THREE.MathUtils.lerp(
        bodyRef.current.rotation.x,
        targetBodyTilt,
        lerpRate,
      )
    }
    if (headRef.current) {
      headRef.current.rotation.x = THREE.MathUtils.lerp(
        headRef.current.rotation.x,
        targetHeadBob,
        lerpRate,
      )
      headRef.current.rotation.y = THREE.MathUtils.lerp(
        headRef.current.rotation.y,
        targetHeadYaw,
        lerpRate,
      )
    }

    // Animação do jato d'água saindo do esguicho
    if (sprayGroupRef.current) {
      sprayGroupRef.current.visible = isSpraying
      if (isSpraying) {
        dropletRefs.current.forEach((drop, idx) => {
          if (!drop) return
          const progress = ((t * 4.5 + idx * 0.14) % 1)
          const dist = 0.4 + progress * 6.0
          drop.position.set(
            Math.sin(t * 22 + idx * 2.1) * 0.14 * progress,
            -0.06 * progress * progress + Math.cos(t * 18 + idx) * 0.08 * progress,
            dist,
          )
          const scale = 0.5 + progress * 1.35
          drop.scale.setScalar(scale)
        })
      }
    }
  })

  return (
    /* y = -0.85 alinha as solas das botas com a base do CapsuleCollider */
    <group ref={rootRef} position={[0, -0.85, 0]}>
      <group ref={bodyRef}>
        {/* Jaqueta de brigadista (vermelho/laranja de combate) */}
        <mesh castShadow receiveShadow position={[0, 0.94, 0]}>
          <boxGeometry args={[0.54, 0.64, 0.34]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.7} />
        </mesh>

        {/* Faixas refletivas amarelo-neon no uniforme */}
        <mesh position={[0, 0.82, 0]}>
          <boxGeometry args={[0.56, 0.08, 0.36]} />
          <meshStandardMaterial
            color="#fde047"
            emissive="#facc15"
            emissiveIntensity={0.35}
            roughness={0.4}
          />
        </mesh>
        <mesh position={[0, 1.06, 0]}>
          <boxGeometry args={[0.56, 0.06, 0.36]} />
          <meshStandardMaterial
            color="#fde047"
            emissive="#facc15"
            emissiveIntensity={0.35}
            roughness={0.4}
          />
        </mesh>

        {/* Tanque pressurizado de água nas costas (-Z) */}
        <group position={[0, 0.98, -0.26]}>
          <mesh castShadow position={[-0.1, 0, 0]}>
            <cylinderGeometry args={[0.11, 0.11, 0.5, 10]} />
            <meshStandardMaterial color="#eab308" metalness={0.35} roughness={0.4} />
          </mesh>
          <mesh castShadow position={[0.1, 0, 0]}>
            <cylinderGeometry args={[0.11, 0.11, 0.5, 10]} />
            <meshStandardMaterial color="#eab308" metalness={0.35} roughness={0.4} />
          </mesh>
          {/* Válvula metálica no topo */}
          <mesh position={[0, 0.28, 0]}>
            <boxGeometry args={[0.26, 0.08, 0.12]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.3} />
          </mesh>
        </group>

        {/* Cabeça + Capacete de brigadista */}
        <group ref={headRef} position={[0, 1.28, 0]}>
          <mesh castShadow receiveShadow position={[0, 0.2, 0]}>
            <boxGeometry args={[0.38, 0.38, 0.38]} />
            <meshStandardMaterial color="#f5cba7" roughness={0.75} />
          </mesh>

          {/* Capacete amarelo com aba */}
          <mesh castShadow position={[0, 0.38, -0.02]}>
            <cylinderGeometry args={[0.24, 0.27, 0.18, 12]} />
            <meshStandardMaterial color="#facc15" roughness={0.35} metalness={0.15} />
          </mesh>
          <mesh castShadow position={[0, 0.31, -0.01]}>
            <cylinderGeometry args={[0.31, 0.33, 0.05, 12]} />
            <meshStandardMaterial color="#eab308" roughness={0.4} />
          </mesh>
          {/* Emblema vermelho frontal do capacete */}
          <mesh position={[0, 0.39, 0.24]}>
            <boxGeometry args={[0.1, 0.1, 0.04]} />
            <meshStandardMaterial color="#dc2626" roughness={0.4} />
          </mesh>

          {/* Óculos / viseira de proteção */}
          <mesh position={[0, 0.23, 0.195]}>
            <boxGeometry args={[0.3, 0.1, 0.04]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0ea5e9"
              emissiveIntensity={0.2}
              roughness={0.15}
              metalness={0.5}
            />
          </mesh>
        </group>

        {/* Braço esquerdo */}
        <group ref={leftArmRef} position={[-0.37, 1.18, 0]}>
          <mesh castShadow position={[0, -0.16, 0]}>
            <boxGeometry args={[0.17, 0.34, 0.17]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.24, 0]}>
            <boxGeometry args={[0.18, 0.06, 0.18]} />
            <meshStandardMaterial color="#fde047" />
          </mesh>
          {/* Luva */}
          <mesh castShadow position={[0, -0.4, 0]}>
            <boxGeometry args={[0.15, 0.16, 0.15]} />
            <meshStandardMaterial color="#1e293b" roughness={0.85} />
          </mesh>
        </group>

        {/* Braço direito + esguicho de água */}
        <group ref={rightArmRef} position={[0.37, 1.18, 0]}>
          <mesh castShadow position={[0, -0.16, 0]}>
            <boxGeometry args={[0.17, 0.34, 0.17]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.24, 0]}>
            <boxGeometry args={[0.18, 0.06, 0.18]} />
            <meshStandardMaterial color="#fde047" />
          </mesh>
          {/* Luva */}
          <mesh castShadow position={[0, -0.4, 0]}>
            <boxGeometry args={[0.15, 0.16, 0.15]} />
            <meshStandardMaterial color="#1e293b" roughness={0.85} />
          </mesh>
          {/* Esguicho metálico na mão */}
          <mesh castShadow position={[0, -0.48, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.045, 0.06, 0.3, 8]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>

        {/* Jato d'água animado saindo da frente do brigadista */}
        <group ref={sprayGroupRef} position={[0.35, 1.15, 0.55]} visible={false}>
          {/* Cone translúcido central do jato */}
          <mesh position={[0, -0.05, 2.8]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.42, 5.6, 10, 1, true]} />
            <meshStandardMaterial
              color="#7dd3fc"
              emissive="#38bdf8"
              emissiveIntensity={0.6}
              transparent
              opacity={0.45}
              depthWrite={false}
            />
          </mesh>

          {/* Gotículas e espuma voando pelo jato */}
          {DROPLET_OFFSETS.map((_, idx) => (
            <mesh
              key={idx}
              ref={(el) => {
                dropletRefs.current[idx] = el
              }}
            >
              <dodecahedronGeometry args={[0.14, 0]} />
              <meshStandardMaterial
                color="#e0f2fe"
                emissive="#38bdf8"
                emissiveIntensity={0.5}
                transparent
                opacity={0.8}
              />
            </mesh>
          ))}
        </group>

        {/* Tablet 3D "Painel do Fogo" na mão do brigadista */}
        <HandheldTablet />

        {/* Perna esquerda */}
        <group ref={leftLegRef} position={[-0.14, 0.62, 0]}>
          <mesh castShadow position={[0, -0.22, 0]}>
            <boxGeometry args={[0.2, 0.44, 0.2]} />
            <meshStandardMaterial color="#1f2937" roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.35, 0]}>
            <boxGeometry args={[0.21, 0.06, 0.21]} />
            <meshStandardMaterial color="#fde047" />
          </mesh>
          <mesh castShadow position={[0, -0.52, 0.04]}>
            <boxGeometry args={[0.22, 0.18, 0.29]} />
            <meshStandardMaterial color="#0f172a" roughness={0.9} />
          </mesh>
        </group>

        {/* Perna direita */}
        <group ref={rightLegRef} position={[0.14, 0.62, 0]}>
          <mesh castShadow position={[0, -0.22, 0]}>
            <boxGeometry args={[0.2, 0.44, 0.2]} />
            <meshStandardMaterial color="#1f2937" roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.35, 0]}>
            <boxGeometry args={[0.21, 0.06, 0.21]} />
            <meshStandardMaterial color="#fde047" />
          </mesh>
          <mesh castShadow position={[0, -0.52, 0.04]}>
            <boxGeometry args={[0.22, 0.18, 0.29]} />
            <meshStandardMaterial color="#0f172a" roughness={0.9} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
