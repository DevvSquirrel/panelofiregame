import { useState } from 'react'
import { ANIMAL_SPOTS } from '../game/worldData'
import { useGameStore } from '../store/useGameStore'
import { OptionsPanel } from './OptionsPanel'

const PAINEL_DO_FOGO_URL = 'https://panorama.sipam.gov.br/painel-do-fogo/'

type MenuView = 'home' | 'instructions' | 'options'

export function MainMenu() {
  const [view, setView] = useState<MenuView>('home')
  const { totalFires, maxWater, muted, startGame, toggleMute } = useGameStore()

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-gradient-to-b from-slate-950/75 via-slate-950/60 to-slate-950/85 p-4 backdrop-blur-[3px]">
      <div className="w-full max-w-lg rounded-3xl border border-orange-400/25 bg-slate-950/90 p-7 shadow-2xl backdrop-blur-xl sm:p-9">
        {/* Cabeçalho */}
        <div className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-orange-400/30 bg-orange-500/15 px-3 py-1 text-[11px] font-bold tracking-widest text-orange-300 uppercase">
            Missão de Proteção da Amazônia
          </span>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white">
            {view === 'options' ? 'Opções' : 'Brigada Florestal 3D'}
          </h1>
          {view === 'home' && (
            <p className="mt-2 text-sm text-slate-300">
              Combata os incêndios na floresta amazônica, salve os animais ameaçados e proteja a
              mata antes que o tempo acabe.
            </p>
          )}
        </div>

        {view === 'home' && (
          <div className="mt-7 space-y-3">
            <button
              type="button"
              onClick={startGame}
              className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-orange-500 to-amber-400 px-6 py-3.5 text-base font-extrabold text-slate-950 shadow-lg shadow-orange-500/20 transition hover:brightness-110"
            >
              Jogar
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setView('instructions')}
                className="cursor-pointer rounded-xl border border-white/15 bg-slate-900/90 px-4 py-3 text-sm font-semibold text-slate-100 transition hover:bg-slate-800"
              >
                Como Jogar
              </button>
              <button
                type="button"
                onClick={() => setView('options')}
                className="cursor-pointer rounded-xl border border-white/15 bg-slate-900/90 px-4 py-3 text-sm font-semibold text-slate-100 transition hover:bg-slate-800"
              >
                Opções
              </button>
            </div>

            {/* Link oficial do Painel do Fogo (CENSIPAM) */}
            <a
              href={PAINEL_DO_FOGO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex w-full items-center justify-between rounded-xl border border-amber-400/30 bg-amber-500/10 px-5 py-3 text-left transition hover:border-amber-400/60 hover:bg-amber-500/20"
            >
              <div>
                <p className="text-sm font-bold text-amber-300 group-hover:text-amber-200">
                  Visitar Painel do Fogo (Site Oficial)
                </p>
                <p className="text-xs text-slate-400">
                  Monitoramento real de incêndios florestais · CENSIPAM
                </p>
              </div>
              <span className="text-lg font-bold text-amber-300 transition group-hover:translate-x-0.5">
                ↗
              </span>
            </a>

            <div className="flex items-center justify-between border-t border-white/10 pt-4 text-xs text-slate-400">
              <span>
                5 min · {totalFires} focos · {ANIMAL_SPOTS.length} animais · {maxWater}L
              </span>
              <button
                type="button"
                onClick={toggleMute}
                className="cursor-pointer rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 font-semibold text-slate-200 transition hover:bg-slate-800"
              >
                {muted ? 'Som: OFF' : 'Som: ON'}
              </button>
            </div>
          </div>
        )}

        {view === 'instructions' && (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-xs text-slate-300">
              <p className="mb-2.5 text-xs font-bold tracking-wider text-amber-300 uppercase">
                Controles
              </p>
              <ul className="space-y-1.5">
                <li>
                  <span className="font-semibold text-white">WASD / Setas:</span> Movimentar o
                  brigadista
                </li>
                <li>
                  <span className="font-semibold text-white">Espaço:</span> Pular
                </li>
                <li>
                  <span className="font-semibold text-sky-300">Clique Esquerdo / F / E:</span>{' '}
                  Disparar jato d&apos;água
                </li>
                <li>
                  <span className="font-semibold text-amber-300">Tab:</span> Abrir / guardar o
                  tablet Painel do Fogo
                </li>
                <li>
                  <span className="font-semibold text-white">Mouse / Scroll:</span> Girar câmera e
                  zoom
                </li>
                <li>
                  <span className="font-semibold text-white">P / Esc:</span> Pausar
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-emerald-500/20 bg-emerald-950/30 p-4 text-xs leading-relaxed text-slate-300">
              <p className="mb-1 font-bold text-emerald-300 uppercase">Objetivo da Missão</p>
              Apague todos os {totalFires} focos em até 5 minutos antes que o fogo consuma a
              floresta. Priorize os focos críticos no{' '}
              <span className="font-semibold text-amber-300">Painel do Fogo (Tab)</span>, mantenha
              distância segura das chamas e reabasteça sua água na Base Central ou no Lago Oeste.
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setView('home')}
                className="flex-1 cursor-pointer rounded-xl border border-white/15 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
              >
                Voltar
              </button>
              <button
                type="button"
                onClick={startGame}
                className="flex-1 cursor-pointer rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-orange-400"
              >
                Jogar Agora
              </button>
            </div>
          </div>
        )}

        {view === 'options' && (
          <div className="mt-6">
            <OptionsPanel onBack={() => setView('home')} />
          </div>
        )}
      </div>
    </div>
  )
}
