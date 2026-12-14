import { create } from 'zustand'
import {
  EDUCATIONAL_CARDS,
  FIRE_SPOTS,
  MAX_WATER_CAPACITY,
  TOTAL_GAME_TIME,
  worldTelemetry,
  type EducationalCard,
} from '../game/worldData'

export type GamePhase = 'menu' | 'playing' | 'paused' | 'gameover'
export type GameOverReason = 'burned' | 'time' | null
export type GraphicsQuality = 'low' | 'medium' | 'high'

interface GameState {
  phase: GamePhase
  gameOverReason: GameOverReason
  extinguished: number
  extinguishedIds: number[]
  totalFires: number
  health: number
  water: number
  maxWater: number
  timeLeft: number
  totalTime: number
  nearFire: boolean
  refilling: boolean
  tabletOpen: boolean
  muted: boolean
  masterVolume: number
  musicVolume: number
  mouseSensitivity: number
  graphicsQuality: GraphicsQuality
  runId: number
  activeCard: EducationalCard | null
  shownCardIds: number[]
  rescueToast: string | null
  animalsSaved: number
  startGame: () => void
  goToMenu: () => void
  togglePause: () => void
  toggleTablet: () => void
  closeTablet: () => void
  resetGame: () => void
  extinguishFire: (fireId: number) => void
  tickTimer: (delta: number) => void
  applyDamage: (amount: number) => void
  consumeWater: (amount: number) => void
  refillWater: (amount: number) => void
  setEnvironmentFlags: (nearFire: boolean, refilling: boolean) => void
  dismissCard: () => void
  notifyAnimalSaved: (message: string) => void
  clearRescueToast: () => void
  toggleMute: () => void
  setMasterVolume: (vol: number) => void
  setMusicVolume: (vol: number) => void
  setMouseSensitivity: (sens: number) => void
  setGraphicsQuality: (quality: GraphicsQuality) => void
}

export const useGameStore = create<GameState>((set) => ({
  phase: 'menu',
  gameOverReason: null,
  extinguished: 0,
  extinguishedIds: [],
  totalFires: FIRE_SPOTS.length,
  health: 100,
  water: MAX_WATER_CAPACITY,
  maxWater: MAX_WATER_CAPACITY,
  timeLeft: TOTAL_GAME_TIME,
  totalTime: TOTAL_GAME_TIME,
  nearFire: false,
  refilling: false,
  tabletOpen: false,
  muted: false,
  masterVolume: 0.85,
  musicVolume: 0.85,
  mouseSensitivity: 0.0032,
  graphicsQuality: 'high',
  runId: 0,
  activeCard: null,
  shownCardIds: [],
  rescueToast: null,
  animalsSaved: 0,

  startGame: () => set({ phase: 'playing', tabletOpen: false }),

  goToMenu: () => {
    worldTelemetry.reset()
    set((state) => ({
      phase: 'menu',
      gameOverReason: null,
      extinguished: 0,
      health: 100,
      water: MAX_WATER_CAPACITY,
      timeLeft: TOTAL_GAME_TIME,
      nearFire: false,
      refilling: false,
      tabletOpen: false,
      activeCard: null,
      shownCardIds: [],
      rescueToast: null,
      animalsSaved: 0,
      runId: state.runId + 1,
    }))
  },

  togglePause: () =>
    set((state) => {
      if (state.phase === 'playing') return { phase: 'paused', tabletOpen: false }
      if (state.phase === 'paused') return { phase: 'playing' }
      return state
    }),

  toggleTablet: () =>
    set((state) => {
      if (state.phase !== 'playing') return state
      return { tabletOpen: !state.tabletOpen }
    }),

  closeTablet: () => set({ tabletOpen: false }),

  resetGame: () => {
    worldTelemetry.reset()
    set((state) => ({
      phase: 'playing',
      gameOverReason: null,
      extinguished: 0,
      extinguishedIds: [],
      health: 100,
      water: MAX_WATER_CAPACITY,
      timeLeft: TOTAL_GAME_TIME,
      nearFire: false,
      refilling: false,
      tabletOpen: false,
      activeCard: null,
      shownCardIds: [],
      rescueToast: null,
      animalsSaved: 0,
      runId: state.runId + 1,
    }))
  },

  extinguishFire: (fireId) =>
    set((state) => {
      if (state.extinguishedIds.includes(fireId)) return state
      const nextIds = [...state.extinguishedIds, fireId]
      const nextCount = Math.min(state.totalFires, nextIds.length)
      const matchingCard = EDUCATIONAL_CARDS.find(
        (c) => c.triggerExtinguished === nextCount && !state.shownCardIds.includes(c.id),
      )

      return {
        extinguishedIds: nextIds,
        extinguished: nextCount,
        activeCard: matchingCard ?? state.activeCard,
        shownCardIds: matchingCard ? [...state.shownCardIds, matchingCard.id] : state.shownCardIds,
      }
    }),

  tickTimer: (delta) =>
    set((state) => {
      if (state.phase !== 'playing') return state
      if (state.extinguished >= state.totalFires) return state

      const nextTime = Math.max(0, state.timeLeft - delta)
      if (nextTime <= 0) {
        return {
          timeLeft: 0,
          phase: 'gameover',
          gameOverReason: 'time',
          tabletOpen: false,
          nearFire: false,
        }
      }
      return { timeLeft: nextTime }
    }),

  applyDamage: (amount) =>
    set((state) => {
      if (state.phase !== 'playing') return state
      const nextHealth = Math.max(0, state.health - amount)
      if (nextHealth <= 0) {
        return {
          health: 0,
          phase: 'gameover',
          gameOverReason: 'burned',
          tabletOpen: false,
          nearFire: false,
        }
      }
      return { health: nextHealth }
    }),

  consumeWater: (amount) =>
    set((state) => ({
      water: Math.max(0, state.water - amount),
    })),

  refillWater: (amount) =>
    set((state) => ({
      water: Math.min(state.maxWater, state.water + amount),
    })),

  setEnvironmentFlags: (nearFire, refilling) =>
    set((state) => {
      if (state.nearFire === nearFire && state.refilling === refilling) return state
      return { nearFire, refilling }
    }),

  dismissCard: () => set({ activeCard: null }),

  notifyAnimalSaved: (message) =>
    set((state) => ({
      rescueToast: message,
      animalsSaved: state.animalsSaved + 1,
    })),

  clearRescueToast: () => set({ rescueToast: null }),

  toggleMute: () => set((state) => ({ muted: !state.muted })),

  setMasterVolume: (vol) => set({ masterVolume: Math.max(0, Math.min(1, vol)) }),

  setMusicVolume: (vol) => set({ musicVolume: Math.max(0, Math.min(1, vol)) }),

  setMouseSensitivity: (sens) =>
    set({ mouseSensitivity: Math.max(0.0012, Math.min(0.007, sens)) }),

  setGraphicsQuality: (graphicsQuality) => set({ graphicsQuality }),
}))
