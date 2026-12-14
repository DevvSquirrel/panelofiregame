import { useEffect } from 'react'
import { audio } from '../assets/audio'
import { useGameStore, type GraphicsQuality } from '../store/useGameStore'

interface OptionsPanelProps {
  onBack: () => void
}

const QUALITY_LABELS: Record<GraphicsQuality, string> = {
  low: 'Baixo',
  medium: 'Médio',
  high: 'Alto',
}

export function OptionsPanel({ onBack }: OptionsPanelProps) {
  const {
    muted,
    masterVolume,
    musicVolume,
    mouseSensitivity,
    graphicsQuality,
    toggleMute,
    setMasterVolume,
    setMusicVolume,
    setMouseSensitivity,
    setGraphicsQuality,
  } = useGameStore()

  useEffect(() => {
    audio.setVolumes(masterVolume, musicVolume)
  }, [masterVolume, musicVolume])

  const sensPercent = Math.round(((mouseSensitivity - 0.0012) / (0.007 - 0.0012)) * 100)

  return (
    <div className="space-y-4 text-left">
      <div className="space-y-4 rounded-2xl border border-white/10 bg-slate-900/85 p-4">
        {/* Áudio Geral */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-200">Volume Geral</span>
            <span className="font-mono font-bold text-amber-300">
              {muted ? 'Mudo' : `${Math.round(masterVolume * 100)}%`}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(masterVolume * 100)}
            onChange={(e) => setMasterVolume(Number(e.target.value) / 100)}
            className="h-2 w-full cursor-pointer accent-amber-400"
          />
        </div>

        {/* Trilha Sonora */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-200">Volume da Trilha Florestal</span>
            <span className="font-mono font-bold text-emerald-300">
              {Math.round(musicVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(musicVolume * 100)}
            onChange={(e) => setMusicVolume(Number(e.target.value) / 100)}
            className="h-2 w-full cursor-pointer accent-emerald-400"
          />
        </div>

        {/* Sensibilidade do Mouse */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-200">Sensibilidade da Câmera (Mouse)</span>
            <span className="font-mono font-bold text-sky-300">{sensPercent}%</span>
          </div>
          <input
            type="range"
            min={12}
            max={70}
            value={Math.round(mouseSensitivity * 10000)}
            onChange={(e) => setMouseSensitivity(Number(e.target.value) / 10000)}
            className="h-2 w-full cursor-pointer accent-sky-400"
          />
        </div>

        {/* Qualidade Gráfica */}
        <div>
          <p className="mb-2 text-xs font-semibold text-slate-200">Qualidade Gráfica</p>
          <div className="grid grid-cols-3 gap-2">
            {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setGraphicsQuality(q)}
                className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  graphicsQuality === q
                    ? 'border-orange-400 bg-orange-500/20 text-orange-300'
                    : 'border-white/10 bg-slate-950/70 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                {QUALITY_LABELS[q]}
              </button>
            ))}
          </div>
        </div>

        {/* Botão Mudo rápido */}
        <div className="flex items-center justify-between border-t border-white/10 pt-3">
          <span className="text-xs font-semibold text-slate-300">Silenciar tudo</span>
          <button
            type="button"
            onClick={toggleMute}
            className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-bold transition ${
              muted
                ? 'bg-red-500/25 text-red-300 hover:bg-red-500/35'
                : 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
            }`}
          >
            {muted ? 'Som: OFF' : 'Som: ON'}
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={onBack}
        className="w-full cursor-pointer rounded-xl border border-white/15 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-slate-800"
      >
        Voltar
      </button>
    </div>
  )
}
