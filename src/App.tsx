import { KeyboardControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense, useEffect } from 'react'
import { KEYBOARD_MAP } from './game/controls'
import { Scene } from './game/Scene'
import { useGameStore } from './store/useGameStore'
import { HUD } from './ui/HUD'

export function App() {
  const graphicsQuality = useGameStore((s) => s.graphicsQuality)
  const dpr: [number, number] =
    graphicsQuality === 'low' ? [0.75, 1] : graphicsQuality === 'medium' ? [1, 1.35] : [1, 2]

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const state = useGameStore.getState()

      if (e.code === 'Tab') {
        e.preventDefault()
        state.toggleTablet()
        return
      }

      if (e.code === 'Escape' && state.tabletOpen) {
        state.closeTablet()
        return
      }

      if (e.code === 'KeyP' || e.code === 'Escape') {
        state.togglePause()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="relative h-full w-full bg-slate-950">
      <KeyboardControls map={KEYBOARD_MAP}>
        <Canvas
          shadows={graphicsQuality !== 'low'}
          dpr={dpr}
          camera={{ position: [0, 8, 12], fov: 50, near: 0.1, far: 360 }}
        >
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        </Canvas>
      </KeyboardControls>

      <HUD />
    </div>
  )
}

export default App
