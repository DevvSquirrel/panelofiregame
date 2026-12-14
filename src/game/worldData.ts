export const MAX_FOREST_RADIUS = 67
export const TOTAL_GAME_TIME = 300 // 5 minutos
export const MAX_WATER_CAPACITY = 200 // 200 litros

export interface FireSpot {
  id: number
  position: [number, number, number]
  sector: string
  size: 'normal' | 'large'
}

export interface WaterStation {
  id: string
  name: string
  position: [number, number, number]
  refillRadius: number
  kind: 'tank' | 'pond'
}

export interface AnimalSpot {
  id: string
  species: 'onca' | 'macaco' | 'capivara' | 'tucano' | 'arara'
  name: string
  fireId: number
  position: [number, number, number]
  thankMessage: string
}

export interface EducationalCard {
  id: number
  triggerExtinguished: number
  title: string
  fact: string
}

export const WATER_STATIONS: WaterStation[] = [
  {
    id: 'base-tank',
    name: 'Base Central (Tanque)',
    position: [4.5, 0, 5.5],
    refillRadius: 4.5,
    kind: 'tank',
  },
  {
    id: 'west-lake',
    name: 'Lago Oeste',
    position: [-34, 0, 6],
    refillRadius: 6.5,
    kind: 'pond',
  },
]

export const FIRE_SPOTS: FireSpot[] = [
  // Próximos à base central
  { id: 0, position: [0, 0, -11], sector: 'Centro-Norte', size: 'normal' },
  { id: 1, position: [-10, 0, -8], sector: 'Centro-Oeste', size: 'normal' },
  { id: 2, position: [11, 0, -7], sector: 'Centro-Leste', size: 'normal' },

  // Setor Norte (médio e distante)
  { id: 3, position: [0, 0, -22], sector: 'Trilha Norte', size: 'normal' },
  { id: 4, position: [-22, 0, -28], sector: 'Noroeste', size: 'large' },
  { id: 5, position: [24, 0, -30], sector: 'Nordeste', size: 'normal' },
  { id: 6, position: [-6, 0, -54], sector: 'Extremo Norte', size: 'large' },
  { id: 7, position: [34, 0, -48], sector: 'Mata Nordeste', size: 'normal' },

  // Setor Leste (distante)
  { id: 8, position: [28, 0, -3], sector: 'Trilha Leste', size: 'normal' },
  { id: 9, position: [54, 0, -14], sector: 'Vale Leste', size: 'large' },
  { id: 10, position: [49, 0, 28], sector: 'Sudeste', size: 'large' },

  // Setor Oeste (distante)
  { id: 11, position: [-26, 0, 16], sector: 'Bosque Oeste', size: 'normal' },
  { id: 12, position: [-54, 0, -16], sector: 'Extremo Oeste', size: 'large' },
  { id: 13, position: [-44, 0, 34], sector: 'Sudoeste', size: 'normal' },

  // Setor Sul (distante)
  { id: 14, position: [5, 0, 32], sector: 'Trilha Sul', size: 'normal' },
  { id: 15, position: [-12, 0, 56], sector: 'Extremo Sul', size: 'large' },
]

export const ANIMAL_SPOTS: AnimalSpot[] = [
  {
    id: 'onca-1',
    species: 'onca',
    name: 'Onça-pintada',
    fireId: 1,
    position: [-14.2, 0, -6.5],
    thankMessage: 'A onça-pintada está segura e agradece!',
  },
  {
    id: 'macaco-1',
    species: 'macaco',
    name: 'Macaco-prego',
    fireId: 2,
    position: [14.8, 0, -5.2],
    thankMessage: 'O macaco-prego comemora pulando de alegria!',
  },
  {
    id: 'tucano-1',
    species: 'tucano',
    name: 'Tucano-toco',
    fireId: 4,
    position: [-16.5, 0, -25.5],
    thankMessage: 'O tucano bateu as asas agradecendo o resgate!',
  },
  {
    id: 'arara-1',
    species: 'arara',
    name: 'Arara-azul',
    fireId: 8,
    position: [32.2, 0, -6.4],
    thankMessage: 'A arara-azul está feliz e livre da fumaça!',
  },
  {
    id: 'capivara-1',
    species: 'capivara',
    name: 'Capivara',
    fireId: 11,
    position: [-29.5, 0, 13.5],
    thankMessage: 'A capivara agradece por salvar a margem do lago!',
  },
]

export const EDUCATIONAL_CARDS: EducationalCard[] = [
  {
    id: 1,
    triggerExtinguished: 1,
    title: 'Rios Voadores da Amazônia',
    fact: 'Uma única samaúma adulta pode liberar até 1.000 litros de água por dia no ar, formando os "rios voadores" que levam chuva para grande parte do Brasil.',
  },
  {
    id: 2,
    triggerExtinguished: 4,
    title: 'O Fogo Não É Natural Aqui',
    fact: 'Diferente do Cerrado, a Floresta Amazônica é naturalmente úmida. Quase todos os incêndios na região começam por ação humana e queimadas fora de controle.',
  },
  {
    id: 3,
    triggerExtinguished: 7,
    title: 'A Fauna Sob Ameaça',
    fact: 'A fumaça densa desorienta aves, macacos e felinos como a onça-pintada, dificultando a fuga e destruindo abrigos e fontes de alimento por anos.',
  },
  {
    id: 4,
    triggerExtinguished: 10,
    title: 'Trabalho dos Brigadistas',
    fact: 'Brigadistas florestais combatem focos iniciais com água, abafadores e aceiros (faixas sem vegetação) para impedir que o fogo alcance a copa das árvores.',
  },
  {
    id: 5,
    triggerExtinguished: 13,
    title: 'Recuperação Lenta da Mata',
    fact: 'Uma área de floresta amazônica gravemente queimada pode levar de 30 a mais de 100 anos para recuperar sua biodiversidade original.',
  },
]

export const MAX_FIRE_INTENSITY = 3.6

export function getInitialFireIntensity(spot: FireSpot): number {
  return spot.size === 'large' ? 1.6 : 0.9
}

/**
 * Telemetria em tempo real (atualizada a 60 FPS sem re-renders do React).
 */
export const worldTelemetry = {
  playerX: 0,
  playerZ: 0,
  playerYaw: 0,
  fireIntensities: FIRE_SPOTS.map((spot) => getInitialFireIntensity(spot)),
  fireMaxIntensities: FIRE_SPOTS.map((spot) => getInitialFireIntensity(spot)),
  reset() {
    this.playerX = 0
    this.playerZ = 0
    this.playerYaw = 0
    this.fireIntensities = FIRE_SPOTS.map((spot) => getInitialFireIntensity(spot))
    this.fireMaxIntensities = FIRE_SPOTS.map((spot) => getInitialFireIntensity(spot))
  },
}
