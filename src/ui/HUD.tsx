import { useEffect, useState } from 'react'
import { audio } from '../assets/audio'
import { ANIMAL_SPOTS, EDUCATIONAL_CARDS } from '../game/worldData'
import { useGameStore } from '../store/useGameStore'
import { MainMenu } from './MainMenu'
import { OptionsPanel } from './OptionsPanel'

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds))
  const mins = Math.floor(s / 60)
  const secs = s % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function HUD() {
  const [pauseOptionsOpen, setPauseOptionsOpen] = useState(false)
  const {
    phase,
    gameOverReason,
    extinguished,
    totalFires,
    health,
    water,
    maxWater,
    timeLeft,
    nearFire,
    refilling,
    tabletOpen,
    muted,
    masterVolume,
    musicVolume,
    activeCard,
    rescueToast,
    animalsSaved,
    goToMenu,
    togglePause,
    toggleTablet,
    resetGame,
    dismissCard,
    clearRescueToast,
    toggleMute,
  } = useGameStore()

  useEffect(() => {
    audio.setMuted(muted)
  }, [muted])

  useEffect(() => {
    audio.setVolumes(masterVolume, musicVolume)
  }, [masterVolume, musicVolume])

  useEffect(() => {
    if (phase !== 'paused') setPauseOptionsOpen(false)
  }, [phase])

  // Fecha o card educativo automaticamente após 22 segundos
  useEffect(() => {
    if (!activeCard) return
    const timer = setTimeout(() => dismissCard(), 22000)
    return () => clearTimeout(timer)
  }, [activeCard, dismissCard])

  // Fecha o aviso de animal salvo após 4.5 segundos
  useEffect(() => {
    if (!rescueToast) return
    const timer = setTimeout(() => clearRescueToast(), 4500)
    return () => clearTimeout(timer)
  }, [rescueToast, clearRescueToast])

  const won = extinguished >= totalFires
  const progressPct = Math.round((extinguished / totalFires) * 100)
  const healthPct = Math.ceil(health)
  const waterLiters = Math.round(water)
  const waterPct = Math.round((water / maxWater) * 100)
  const lowTime = timeLeft <= 30
  const warnTime = timeLeft <= 60 && !lowTime

  if (phase === 'menu') {
    return <MainMenu />
  }

  return (
    <>
      {/* Vinheta vermelha de dano por calor/fogo */}
      {phase === 'playing' && nearFire && (
        <div
          className="pointer-events-none fixed inset-0 z-10 animate-pulse"
          style={{
            boxShadow: 'inset 0 0 110px 28px rgba(220, 38, 38, 0.65)',
          }}
        />
      )}

      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
        {/* Barra superior */}
        <div className="flex items-start justify-between gap-4">
          {/* Painel de status do brigadista */}
          <div className="pointer-events-auto w-64 space-y-2.5 rounded-xl border border-orange-500/25 bg-slate-950/80 p-3.5 backdrop-blur-md">
            {/* Focos */}
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold tracking-wider text-orange-300 uppercase">
                  Focos apagados
                </span>
                <span className="font-bold text-white">
                  {extinguished}/{totalFires}
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-orange-500 to-emerald-400 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Vida */}
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-300 uppercase">Vida</span>
                <span
                  className={`font-bold ${
                    healthPct <= 30 ? 'text-red-400' : 'text-emerald-400'
                  }`}
                >
                  {healthPct}%
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${
                    healthPct <= 30
                      ? 'bg-red-500'
                      : healthPct <= 60
                        ? 'bg-amber-400'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${healthPct}%` }}
                />
              </div>
            </div>

            {/* Água (200L) */}
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-sky-300 uppercase">Tanque d&apos;água</span>
                <span
                  className={`font-bold ${waterPct <= 15 ? 'text-red-400' : 'text-sky-400'}`}
                >
                  {waterLiters} / {maxWater} L
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-100 ${
                    waterPct <= 15 ? 'bg-red-400' : 'bg-sky-400'
                  }`}
                  style={{ width: `${waterPct}%` }}
                />
              </div>
            </div>

            {/* Animais salvos */}
            <div className="flex items-center justify-between border-t border-white/10 pt-2 text-xs">
              <span className="font-medium text-emerald-300">Animais resgatados</span>
              <span className="font-bold text-white">
                {animalsSaved}/{ANIMAL_SPOTS.length}
              </span>
            </div>

            {/* Alertas contextuais */}
            {phase === 'playing' && nearFire && (
              <p className="rounded-md bg-red-500/20 px-2 py-1 text-center text-xs font-semibold text-red-300">
                Muito perto do fogo! Afaste-se!
              </p>
            )}
            {phase === 'playing' && refilling && waterLiters < maxWater && (
              <p className="rounded-md bg-sky-500/20 px-2 py-1 text-center text-xs font-semibold text-sky-300">
                Reabastecendo tanque ({waterLiters}L)...
              </p>
            )}
            {phase === 'playing' && waterLiters === 0 && !refilling && (
              <p className="rounded-md bg-amber-500/20 px-2 py-1 text-center text-xs font-semibold text-amber-300">
                Sem água! Consulte o Painel do Fogo (Tab)
              </p>
            )}
          </div>

          {/* Cronômetro central + toast de animal resgatado */}
          <div className="flex flex-col items-center gap-2">
            <div
              className={`rounded-xl border px-5 py-2 text-center backdrop-blur-md transition ${
                lowTime
                  ? 'animate-pulse border-red-500/70 bg-red-950/85 text-red-200'
                  : warnTime
                    ? 'border-amber-400/50 bg-slate-950/85 text-amber-300'
                    : 'border-white/15 bg-slate-950/80 text-white'
              }`}
            >
              <p className="text-[10px] font-semibold tracking-widest uppercase opacity-75">
                Tempo restante
              </p>
              <p className="font-mono text-2xl font-extrabold tracking-tight">
                {formatTime(timeLeft)}
              </p>
            </div>

            {phase === 'playing' && rescueToast && (
              <div className="rounded-xl border border-emerald-400/45 bg-emerald-950/90 px-4 py-2 text-center text-sm font-semibold text-emerald-200 shadow-lg backdrop-blur-md">
                {rescueToast}
              </div>
            )}
          </div>

          {/* Botões superiores direitos */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
            {phase === 'playing' && (
              <button
                type="button"
                onClick={toggleTablet}
                className="cursor-pointer rounded-lg border border-orange-400/35 bg-slate-950/80 px-3 py-2 text-sm font-semibold text-amber-300 backdrop-blur-md transition hover:bg-slate-800"
              >
                {tabletOpen ? 'Guardar Painel [Tab]' : 'Painel do fogo [Tab]'}
              </button>
            )}

            <button
              type="button"
              onClick={toggleMute}
              className="cursor-pointer rounded-lg border border-white/10 bg-slate-950/80 px-3 py-2 text-sm font-medium text-slate-200 backdrop-blur-md transition hover:bg-slate-800"
            >
              {muted ? 'Som: OFF' : 'Som: ON'}
            </button>

            <button
              type="button"
              onClick={togglePause}
              className="cursor-pointer rounded-lg border border-white/10 bg-slate-950/80 px-3 py-2 text-sm font-medium text-slate-200 backdrop-blur-md transition hover:bg-slate-800"
            >
              {phase === 'paused' ? 'Continuar' : 'Pausar'}
            </button>
            <button
              type="button"
              onClick={resetGame}
              className="cursor-pointer rounded-lg border border-white/10 bg-slate-950/80 px-3 py-2 text-sm font-medium text-slate-200 backdrop-blur-md transition hover:bg-slate-800"
            >
              Reiniciar
            </button>
          </div>
        </div>

        {/* Overlays centrais */}
        {phase === 'paused' && (
          <div className="pointer-events-auto mx-auto w-full max-w-md rounded-2xl border border-white/15 bg-slate-950/90 p-7 text-center shadow-2xl backdrop-blur-lg">
            <h2 className="text-2xl font-bold text-white">
              {pauseOptionsOpen ? 'Opções' : 'Jogo Pausado'}
            </h2>
            {pauseOptionsOpen ? (
              <div className="mt-5">
                <OptionsPanel onBack={() => setPauseOptionsOpen(false)} />
              </div>
            ) : (
              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={togglePause}
                  className="cursor-pointer rounded-xl bg-sky-500 px-5 py-2.5 font-semibold text-slate-950 transition hover:bg-sky-400"
                >
                  Continuar
                </button>
                <button
                  type="button"
                  onClick={() => setPauseOptionsOpen(true)}
                  className="cursor-pointer rounded-xl border border-white/15 bg-slate-800 px-5 py-2.5 font-medium text-white transition hover:bg-slate-700"
                >
                  Opções
                </button>
                <button
                  type="button"
                  onClick={resetGame}
                  className="cursor-pointer rounded-xl border border-white/15 bg-slate-800 px-5 py-2.5 font-medium text-white transition hover:bg-slate-700"
                >
                  Reiniciar
                </button>
                <button
                  type="button"
                  onClick={goToMenu}
                  className="cursor-pointer rounded-xl border border-white/10 bg-slate-900 px-5 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
                >
                  Menu Principal
                </button>
              </div>
            )}
          </div>
        )}

        {phase === 'gameover' && (
          <div className="pointer-events-auto mx-auto max-w-md rounded-2xl border border-red-500/45 bg-slate-950/90 p-7 text-center shadow-2xl backdrop-blur-lg">
            <h2 className="text-2xl font-extrabold text-red-400">
              {gameOverReason === 'time'
                ? 'A Floresta Foi Consumida!'
                : 'Brigadista Ferido!'}
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              {gameOverReason === 'time'
                ? 'O tempo acabou e as chamas se espalharam por toda a floresta amazônica. Priorize os focos mais críticos no Painel do Fogo!'
                : 'Você chegou perto demais das chamas. Mantenha distância segura ao usar o jato d’água!'}
            </p>
            <p className="mt-3 text-xs text-slate-400">
              Focos apagados: {extinguished}/{totalFires} · Animais resgatados: {animalsSaved}/
              {ANIMAL_SPOTS.length}
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={resetGame}
                className="w-full cursor-pointer rounded-xl bg-red-500 px-5 py-2.5 font-semibold text-white transition hover:bg-red-400"
              >
                Tentar novamente
              </button>
              <button
                type="button"
                onClick={goToMenu}
                className="w-full cursor-pointer rounded-xl border border-white/10 bg-slate-900 px-5 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
              >
                Menu Principal
              </button>
            </div>
          </div>
        )}

        {phase === 'playing' && won && !tabletOpen && (
          <div className="pointer-events-auto mx-auto max-w-md rounded-2xl border border-emerald-400/40 bg-slate-950/90 p-7 text-center shadow-2xl backdrop-blur-lg">
            <h2 className="text-2xl font-extrabold text-emerald-400">Amazônia Salva!</h2>
            <p className="mt-2 text-sm text-slate-300">
              Parabéns, brigadista! Você controlou todos os {totalFires} focos de incêndio e
              resgatou {animalsSaved}/{ANIMAL_SPOTS.length} animais com{' '}
              <span className="font-mono font-bold text-white">{formatTime(timeLeft)}</span> de
              sobra.
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={resetGame}
                className="w-full cursor-pointer rounded-xl bg-emerald-400 px-5 py-2.5 font-semibold text-slate-950 transition hover:bg-emerald-300"
              >
                Jogar novamente
              </button>
              <button
                type="button"
                onClick={goToMenu}
                className="w-full cursor-pointer rounded-xl border border-white/10 bg-slate-900 px-5 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
              >
                Menu Principal
              </button>
            </div>
          </div>
        )}

        {/* Rodapé com controles + Card Educativo */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2 text-xs text-slate-300 backdrop-blur-md">
            <span className="font-semibold text-white">WASD</span> Mover ·{' '}
            <span className="font-semibold text-white">Espaço</span> Pular ·{' '}
            <span className="font-semibold text-sky-300">Clique Esq. / F</span> Jato d&apos;água ·{' '}
            <span className="font-semibold text-amber-300">Tab</span> Painel do fogo ·{' '}
            <span className="font-semibold text-white">Mouse</span> Câmera ·{' '}
            <span className="font-semibold text-white">P / Esc</span> Pausar
          </div>

          {/* Card educativo ampliado (5 curiosidades ao longo do jogo, 22s na tela) */}
          {phase === 'playing' && activeCard && (
            <div className="pointer-events-auto w-full max-w-lg rounded-2xl border-2 border-emerald-400/45 bg-slate-950/92 p-5 shadow-2xl shadow-emerald-950/60 backdrop-blur-md">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold tracking-widest text-emerald-400 uppercase">
                    Curiosidade Amazônica ({activeCard.id}/{EDUCATIONAL_CARDS.length})
                  </p>
                  <h3 className="mt-1 text-lg font-extrabold text-white">{activeCard.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={dismissCard}
                  className="cursor-pointer rounded-lg border border-white/10 px-2 py-1 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
                >
                  ✕
                </button>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-200">{activeCard.fact}</p>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
