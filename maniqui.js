// ============================================================
// maniqui.js · Busto de maniquí procedural (sin modelos externos)
// Se parte de una esfera y se deforman sus vértices para formar
// nariz, cuencas de los ojos, pómulos, labios y mandíbula.
// Unidades: centímetros.
// ============================================================
import * as THREE from 'three';

export function crearManiqui() {
  const grupo = new THREE.Group();
  grupo.name = 'maniqui';

  const material = new THREE.MeshPhysicalMaterial({
    color: 0xf1ede6, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25
  });

  // ---------- Cabeza: esfera deformada vértice por vértice ----------
  const geo = new THREE.SphereGeometry(1, 128, 128);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const gauss = (d2, sigma) => Math.exp(-d2 / (2 * sigma * sigma));

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    let x = v.x * 7.2, y = v.y * 10.2, z = v.z * 9.0;   // ESCALADO a elipsoide

    // Mandíbula: más angosta hacia abajo
    if (v.y < -0.1) {
      const k = (-v.y - 0.1) / 0.9;
      x *= 1 - 0.28 * k * k;
      z *= 1 - 0.12 * k;
    }

    if (v.z > 0) {
      const frente = v.z;     // los rasgos solo afectan la cara (frente de la esfera)
      // Nariz: crece de arriba hacia la punta
      let perfil = 0;
      if (y < 1.6 && y > -4.6) perfil = (1.6 - y) / 6.2;
      else if (y <= -4.6) perfil = gauss((y + 4.6) ** 2, 0.35);
      z += 2.4 * gauss(x * x, 0.75) * perfil * frente;
      // Cuencas de los ojos y pómulos
      for (const s of [-1, 1]) {
        z -= 0.9 * gauss((x - s * 3.1) ** 2 + (y - 0.4) ** 2, 1.2) * frente;
        z += 0.4 * gauss((x - s * 4.2) ** 2 + (y + 2.2) ** 2, 1.5) * frente;
      }
      // Labios
      z += 0.45 * Math.exp(-(x * x) / (2 * 1.6 * 1.6) - ((y + 6.6) ** 2) / (2 * 0.45 * 0.45)) * frente;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  const cabeza = new THREE.Mesh(geo, material);
  cabeza.castShadow = true;
  cabeza.receiveShadow = true;
  grupo.add(cabeza);

  // ---------- Orejas ----------
  for (const s of [-1, 1]) {
    const oreja = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), material);
    oreja.scale.set(0.7, 2.4, 1.5);
    oreja.position.set(s * 7.0, -1.0, -0.8);
    oreja.castShadow = true;
    grupo.add(oreja);
  }

  // ---------- Cuello, busto y base ----------
  const cuello = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.4, 10, 48), material);
  cuello.position.set(0, -13, -1.5);
  cuello.castShadow = true;
  grupo.add(cuello);

  const busto = new THREE.Mesh(
    new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), material);
  busto.scale.set(15, 8, 8.5);
  busto.position.set(0, -22, -1.5);
  busto.castShadow = true;
  grupo.add(busto);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(6, 7, 2, 48),
    new THREE.MeshStandardMaterial({ color: 0x1e1e22, metalness: 0.6, roughness: 0.3 }));
  base.position.set(0, -23, -1.5);
  base.castShadow = true;
  base.receiveShadow = true;
  grupo.add(base);

  // ---------- Ancla: punto entre los ojos donde se colocan los lentes ----------
  const ancla = new THREE.Object3D();
  ancla.name = 'anclaLentes';
  ancla.position.set(0, 0.4, 9.7);
  grupo.add(ancla);

  return { grupo, ancla };
}
