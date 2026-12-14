import * as THREE from 'three'

/**
 * Estado compartilhado em tempo real do jato d'água do brigadista
 * (atualizado a cada frame sem causar re-renders no React).
 */
export const playerSpray = {
  active: false,
  origin: new THREE.Vector3(),
  direction: new THREE.Vector3(0, 0, -1),
}
