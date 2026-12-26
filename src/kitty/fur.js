// Cel-shaded cats have no shell fur: these stand-ins keep the Kittypet cat code unchanged.
import * as THREE from 'three';
export const FUR = { shells: 0 };
export function furMaterial() {
  return { userData: { fur: { uFlow: { value: new THREE.Vector3() } } } };
}
export function furShells() { return null; }
export function furShellsForMesh() {}
