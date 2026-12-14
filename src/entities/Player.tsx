import { useKeyboardControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import {
  CapsuleCollider,
  RigidBody,
  useRapier,
  type RapierRigidBody,
} from '@react-three/rapier'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { audio } from '../assets/audio'
import type { ControlName } from '../game/controls'
import { playerSpray } from '../game/sprayState'
import { getTerrainHeight } from '../game/terrain'
import {
  FIRE_SPOTS,
  MAX_FOREST_RADIUS,
  WATER_STATIONS,
  worldTelemetry,
} from '../game/worldData'
import { useGameStore } from '../store/useGameStore'
import { PlayerModel, type PlayerAnimState } from './PlayerModel'

const MOVE_SPEED = 9.0
const JUMP_FORCE = 9.2
const CAMERA_FOLLOW_TURN_SPEED = 2.1
const MIN_PITCH = 0.12
const MAX_PITCH = 1.15
const MIN_DISTANCE = 4.2
const MAX_DISTANCE = 13.0

const WATER_DRAIN_PER_SEC = 16
const WATER_REFILL_PER_SEC = 65
const FIRE_DAMAGE_PER_SEC = 24

const FOOT_RAY_OFFSETS: [number, number][] = [
  [0, 0],
  [0.24, 0],
  [-0.24, 0],
  [0, 0.24],
  [0, -0.24],
]

export function Player() {
  const { rapier, world } = useRapier()
  const { gl } = useThree()
  const bodyRef = useRef<RapierRigidBody>(null)
  const jumpPressedRef = useRef(false)
  const [, getKeys] = useKeyboardControls<ControlName>()

  const yawRef = useRef(0)
  const pitchRef = useRef(0.36)
  const distanceRef = useRef(6.8)
  const isMouseDownRef = useRef(false)
  const isRightDraggingRef = useRef(false)
  const lastMouseMoveRef = useRef(0)

  const animRef = useRef<PlayerAnimState>({
    speed: 0,
    vy: 0,
    isGrounded: true,
    facingAngle: Math.PI,
    isSpraying: false,
    tabletOpen: false,
  })

  const phase = useGameStore((s) => s.phase)
  const muted = useGameStore((s) => s.muted)
  const runId = useGameStore((s) => s.runId)

  const cameraTarget = useRef(new THREE.Vector3())
  const desiredCameraPos = useRef(new THREE.Vector3())
  const lookTarget = useRef(new THREE.Vector3())

  useEffect(() => {
    const domElement = gl.domElement

    const onMouseDown = (e: MouseEvent) => {
      const { phase: p, tabletOpen } = useGameStore.getState()
      if (p !== 'playing' || tabletOpen) return
      if (e.button === 0) {
        if (document.pointerLockElement !== domElement) {
          domElement.requestPointerLock?.()
        }
        isMouseDownRef.current = true
      } else if (e.button === 2) {
        isRightDraggingRef.current = true
      }
    }

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) isMouseDownRef.current = false
      if (e.button === 2) isRightDraggingRef.current = false
    }

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault()
    }

    const onMouseMove = (e: MouseEvent) => {
      const { phase: p, tabletOpen, mouseSensitivity } = useGameStore.getState()
      if (p !== 'playing' || tabletOpen) return
      const isLocked = document.pointerLockElement === domElement
      if (!isLocked && !isRightDraggingRef.current) return

      yawRef.current -= e.movementX * mouseSensitivity
      pitchRef.current = THREE.MathUtils.clamp(
        pitchRef.current + e.movementY * mouseSensitivity,
        MIN_PITCH,
        MAX_PITCH,
      )
      lastMouseMoveRef.current = performance.now()
    }

    const onWheel = (e: WheelEvent) => {
      const { phase: p, tabletOpen } = useGameStore.getState()
      if (p !== 'playing' || tabletOpen) return
      distanceRef.current = THREE.MathUtils.clamp(
        distanceRef.current + e.deltaY * 0.004,
        MIN_DISTANCE,
        MAX_DISTANCE,
      )
    }

    domElement.addEventListener('mousedown', onMouseDown)
    domElement.addEventListener('contextmenu', onContextMenu)
    window.addEventListener('mouseup', onMouseUp)
    window.addEventListener('mousemove', onMouseMove)
    domElement.addEventListener('wheel', onWheel, { passive: true })

    return () => {
      domElement.removeEventListener('mousedown', onMouseDown)
      domElement.removeEventListener('contextmenu', onContextMenu)
      window.removeEventListener('mouseup', onMouseUp)
      window.removeEventListener('mousemove', onMouseMove)
      domElement.removeEventListener('wheel', onWheel)
    }
  }, [gl])

  // Libera o cursor ao pausar, abrir tablet ou terminar
  const tabletOpen = useGameStore((s) => s.tabletOpen)
  useEffect(() => {
    if (phase !== 'playing' || tabletOpen) {
      isMouseDownRef.current = false
      playerSpray.active = false
      if (document.pointerLockElement === gl.domElement) {
        document.exitPointerLock?.()
      }
    }
  }, [phase, tabletOpen, gl])

  useEffect(() => {
    const body = bodyRef.current
    if (!body) return
    yawRef.current = 0
    pitchRef.current = 0.36
    distanceRef.current = 6.8
    animRef.current.facingAngle = Math.PI
    animRef.current.isSpraying = false
    playerSpray.active = false
    body.setTranslation({ x: 0, y: 2, z: 0 }, true)
    body.setLinvel({ x: 0, y: 0, z: 0 }, true)
    body.setAngvel({ x: 0, y: 0, z: 0 }, true)
  }, [runId])

  useFrame((state, delta) => {
    const body = bodyRef.current
    if (!body) return

    const pos = body.translation()
    const store = useGameStore.getState()

    if (store.phase === 'playing') {
      store.tickTimer(delta)
      const { forward, backward, left, right, jump, spray } = getKeys()
      const vel = body.linvel()

      const forwardInput = (forward ? 1 : 0) - (backward ? 1 : 0)
      const rightInput = (right ? 1 : 0) - (left ? 1 : 0)

      const mouseIdle = performance.now() - lastMouseMoveRef.current > 200
      if (rightInput !== 0 && mouseIdle && !store.tabletOpen) {
        yawRef.current -= rightInput * CAMERA_FOLLOW_TURN_SPEED * delta
      }

      const yaw = yawRef.current
      const camForwardX = -Math.sin(yaw)
      const camForwardZ = -Math.cos(yaw)
      const camRightX = Math.cos(yaw)
      const camRightZ = -Math.sin(yaw)

      let dirX = camForwardX * forwardInput + camRightX * rightInput
      let dirZ = camForwardZ * forwardInput + camRightZ * rightInput

      const dirLen = Math.hypot(dirX, dirZ)
      if (dirLen > 0) {
        dirX /= dirLen
        dirZ /= dirLen
      }

      let vx = dirX * MOVE_SPEED
      let vz = dirZ * MOVE_SPEED

      // Mantém o brigadista dentro do perímetro da grande floresta
      const distFromCenter = Math.hypot(pos.x, pos.z)
      if (distFromCenter > MAX_FOREST_RADIUS) {
        const nx = pos.x / distFromCenter
        const nz = pos.z / distFromCenter
        const outwardDot = vx * nx + vz * nz
        if (outwardDot > 0) {
          vx -= nx * outwardDot
          vz -= nz * outwardDot
        }
      }

      // Detecção precisa de chão via raycast em 5 pontos sob os pés
      let isGrounded = false
      const rayStartY = pos.y - 0.35
      const maxRayDist = 0.62
      for (const [ox, oz] of FOOT_RAY_OFFSETS) {
        const ray = new rapier.Ray(
          { x: pos.x + ox, y: rayStartY, z: pos.z + oz },
          { x: 0, y: -1, z: 0 },
        )
        const hit = world.castRay(
          ray,
          maxRayDist,
          true,
          rapier.QueryFilterFlags.EXCLUDE_SENSORS,
          undefined,
          undefined,
          body,
        )
        if (hit !== null) {
          isGrounded = true
          break
        }
      }

      let vy = vel.y
      if (jump && !jumpPressedRef.current && isGrounded) {
        vy = JUMP_FORCE
        jumpPressedRef.current = true
        audio.playJump(muted)
      } else if (!jump) {
        jumpPressedRef.current = false
      }

      body.setLinvel({ x: vx, y: vy, z: vz }, true)

      // Verifica reabastecimento em estações de água
      let isRefilling = false
      for (const station of WATER_STATIONS) {
        const dist = Math.hypot(pos.x - station.position[0], pos.z - station.position[2])
        if (dist <= station.refillRadius) {
          isRefilling = true
          break
        }
      }

      if (isRefilling && store.water < store.maxWater) {
        store.refillWater(WATER_REFILL_PER_SEC * delta)
        audio.playRefillPulse(muted)
      }

      // Verifica dano por proximidade e calcula proximidade sonora do incêndio mais próximo
      let isNearFire = false
      let maxFireAudioProximity = 0
      for (const spot of FIRE_SPOTS) {
        const intensity = worldTelemetry.fireIntensities[spot.id]
        if (intensity <= 0.05) continue
        const dx = pos.x - spot.position[0]
        const dz = pos.z - spot.position[2]
        const horizDist = Math.hypot(dx, dz)
        const fireY = getTerrainHeight(spot.position[0], spot.position[2]) + spot.position[1]
        const dy = Math.abs(pos.y - fireY)
        const dangerRadius = Math.min(5.2, 1.7 + intensity * 1.15)

        // Proximidade sonora (até ~22m de distância, escalando com o tamanho do fogo)
        const hearRadius = 15 + intensity * 4.5
        if (horizDist < hearRadius) {
          const prox = (1 - horizDist / hearRadius) * Math.min(1.2, 0.65 + intensity * 0.25)
          if (prox > maxFireAudioProximity) maxFireAudioProximity = Math.min(1, prox)
        }

        if (horizDist < dangerRadius && dy < 3.5) {
          isNearFire = true
        }
      }

      if (isNearFire) {
        store.applyDamage(FIRE_DAMAGE_PER_SEC * delta)
        audio.playDamagePulse(muted)
      }

      store.setEnvironmentFlags(isNearFire, isRefilling)

      // Só dispara água se tiver água no tanque
      const wantsSpray = Boolean((spray || isMouseDownRef.current) && !store.tabletOpen)
      const isSpraying = wantsSpray && store.water > 0

      if (isSpraying) {
        store.consumeWater(WATER_DRAIN_PER_SEC * delta)
        audio.playSprayPulse(muted)
      }

      const horizontalSpeed = Math.hypot(vx, vz)
      animRef.current.speed = horizontalSpeed
      animRef.current.vy = vy
      animRef.current.isGrounded = isGrounded
      animRef.current.isSpraying = isSpraying
      animRef.current.tabletOpen = store.tabletOpen

      // Som de pegadas na terra/folhagem enquanto caminha no chão
      if (isGrounded && horizontalSpeed > 0.6) {
        audio.playFootstep(muted)
      }

      // Som vivo da floresta (vento + pássaros) + som espacial do incêndio
      const activeFireRatio = Math.max(0, (store.totalFires - store.extinguished) / store.totalFires)
      audio.updateAmbience(true, muted, maxFireAudioProximity, activeFireRatio)

      if (isSpraying || store.tabletOpen) {
        animRef.current.facingAngle = yaw + Math.PI
      } else if (horizontalSpeed > 0.1) {
        animRef.current.facingAngle = Math.atan2(vx, vz)
      } else {
        animRef.current.facingAngle = yaw + Math.PI
      }

      playerSpray.active = isSpraying
      playerSpray.origin.set(pos.x, pos.y + 0.3, pos.z)
      playerSpray.direction.set(camForwardX, 0, camForwardZ).normalize()

      // Atualiza telemetria para o tablet tático
      worldTelemetry.playerX = pos.x
      worldTelemetry.playerZ = pos.z
      worldTelemetry.playerYaw = yaw

      // Proteção extra relativa à altura real do relevo
      const terrainY = getTerrainHeight(pos.x, pos.z)
      if (pos.y < terrainY - 4) {
        body.setTranslation({ x: pos.x, y: terrainY + 2, z: pos.z }, true)
        body.setLinvel({ x: 0, y: 0, z: 0 }, true)
      }
    } else {
      animRef.current.speed = 0
      animRef.current.isSpraying = false
      animRef.current.tabletOpen = false
      playerSpray.active = false
      audio.updateAmbience(false, muted, 0, 0)
    }

    // Câmera em 3ª pessoa (aproxima sobre o ombro quando o brigadista olha o Painel do Fogo)
    const yaw = yawRef.current
    const pitch = pitchRef.current
    const distance = distanceRef.current
    const smooth = 1 - Math.exp(-10 * delta)
    const pivotY = pos.y + 0.85

    if (store.phase === 'playing' && store.tabletOpen) {
      const camForwardX = -Math.sin(yaw)
      const camForwardZ = -Math.cos(yaw)
      const camRightX = Math.cos(yaw)
      const camRightZ = -Math.sin(yaw)

      desiredCameraPos.current.set(
        pos.x + camRightX * 0.94 - camForwardX * 0.62,
        pos.y + 0.56,
        pos.z + camRightZ * 0.94 - camForwardZ * 0.62,
      )
      lookTarget.current.set(
        pos.x + camRightX * 0.72 + camForwardX * 0.68,
        pos.y + 0.47,
        pos.z + camRightZ * 0.72 + camForwardZ * 0.68,
      )
    } else {
      const horizDist = Math.cos(pitch) * distance
      const camX = pos.x + Math.sin(yaw) * horizDist
      const camZ = pos.z + Math.cos(yaw) * horizDist
      const minCamY = getTerrainHeight(camX, camZ) + 0.65
      const camY = Math.max(minCamY, pivotY + Math.sin(pitch) * distance)

      desiredCameraPos.current.set(camX, camY, camZ)
      lookTarget.current.set(pos.x, pivotY, pos.z)
    }

    state.camera.position.lerp(desiredCameraPos.current, smooth)
    cameraTarget.current.lerp(lookTarget.current, smooth)
    state.camera.lookAt(cameraTarget.current)
  })

  return (
    <RigidBody
      ref={bodyRef}
      name="player"
      colliders={false}
      ccd
      mass={1}
      type="dynamic"
      position={[0, 2, 0]}
      enabledRotations={[false, false, false]}
      linearDamping={0}
    >
      <CapsuleCollider
        args={[0.4, 0.45]}
        friction={0}
        frictionCombineRule={rapier.CoefficientCombineRule.Min}
        restitution={0}
      />

      <PlayerModel animRef={animRef} />
    </RigidBody>
  )
}
