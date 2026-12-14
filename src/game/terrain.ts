/**
 * Altura do relevo da floresta amazônica em qualquer coordenada (x, z).
 * Mantém a base central e os lagos nivelados e cria colinas suaves no restante do mapa.
 */
export function getTerrainHeight(x: number, z: number): number {
  const centerDist = Math.hypot(x, z)
  const centerMask = Math.min(1, Math.max(0, (centerDist - 7.5) / 10))

  // Lago Oeste (-34, 6)
  const westLakeDist = Math.hypot(x + 34, z - 6)
  const westMask = Math.min(1, Math.max(0, (westLakeDist - 6.5) / 8))

  const mask = centerMask * westMask

  const h1 = Math.sin(x * 0.048) * Math.cos(z * 0.048) * 2.9
  const h2 = Math.sin(x * 0.092 + 1.2) * Math.sin(z * 0.085 - 0.8) * 1.25
  const h3 = Math.cos((x - z) * 0.036) * 1.1

  return (h1 + h2 + h3) * mask
}
