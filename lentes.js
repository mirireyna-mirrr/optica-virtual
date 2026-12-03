// ============================================================
// lentes.js · Catálogo y construcción procedural de los lentes 3D
// Unidades: centímetros. Origen = centro del puente (entre los ojos).
// Ejes: +X hacia la derecha de la imagen, +Y arriba, +Z hacia la cámara.
// ============================================================
import * as THREE from 'three';

// ---------- Catálogo de armazones ----------
export const MODELOS = [
  {
    id: 'aviador', nombre: 'Aviador Clásico', precio: 1850,
    tipo: 'metal', forma: 'aviador', a: 2.85, b: 2.4, puenteAncho: 1.7, grosor: 0.1,
    colores: ['oro', 'plata', 'negroMate'],
    descripcion: 'Metal ligero, doble puente y plaquetas de silicón'
  },
  {
    id: 'redondo', nombre: 'Redondo Vintage', precio: 1490,
    tipo: 'metal', forma: 'redondo', a: 2.3, b: 2.3, puenteAncho: 1.9, grosor: 0.12,
    colores: ['oroRosa', 'oro', 'negroMate', 'plata'],
    descripcion: 'Estilo retro con puente tipo ojo de cerradura'
  },
  {
    id: 'wayfarer', nombre: 'Wayfarer Urbano', precio: 1290,
    tipo: 'acetato', forma: 'wayfarer', a: 2.65, b: 2.05, puenteAncho: 1.8, grosor: 0.42, cejaGruesa: true,
    colores: ['negro', 'carey', 'azulMarino', 'cristal'],
    descripcion: 'Acetato grueso, ideal para uso diario'
  },
  {
    id: 'gatito', nombre: 'Cat Eye Glam', precio: 1690,
    tipo: 'acetato', forma: 'gatito', a: 2.7, b: 1.95, puenteAncho: 1.8, grosor: 0.4, cejaGruesa: true,
    colores: ['vino', 'negro', 'carey', 'cristal'],
    descripcion: 'Esquinas elevadas con un toque elegante'
  },
  {
    id: 'rectangular', nombre: 'Rectangular Ejecutivo', precio: 1590,
    tipo: 'acetato', forma: 'rectangular', a: 2.75, b: 1.6, puenteAncho: 1.8, grosor: 0.3,
    colores: ['azulMarino', 'negro', 'carey', 'cristal'],
    descripcion: 'Líneas rectas para un look profesional'
  }
];

// ---------- Colores / materiales del armazón ----------
export const COLORES = {
  oro:        { nombre: 'Oro',             hex: '#d6b25e', metal: true,  rugosidad: 0.22 },
  plata:      { nombre: 'Plata',           hex: '#d7dade', metal: true,  rugosidad: 0.18 },
  negroMate:  { nombre: 'Negro mate',      hex: '#2b2b2d', metal: true,  rugosidad: 0.55 },
  oroRosa:    { nombre: 'Oro rosa',        hex: '#d9a38f', metal: true,  rugosidad: 0.22 },
  negro:      { nombre: 'Negro brillante', hex: '#0e0e10', metal: false, rugosidad: 0.18 },
  carey:      { nombre: 'Carey',           hex: '#6b3a17', metal: false, rugosidad: 0.15, textura: true },
  vino:       { nombre: 'Vino',            hex: '#5a0f22', metal: false, rugosidad: 0.2 },
  azulMarino: { nombre: 'Azul marino',     hex: '#1c2b4d', metal: false, rugosidad: 0.2 },
  cristal:    { nombre: 'Cristal',         hex: '#dfe8ee', metal: false, rugosidad: 0.05, transparente: true }
};

// ---------- Tipos de mica ----------
export const MICAS = [
  { id: 'transparente', nombre: 'Transparente',     color: '#ffffff', opacidad: 0.12, muestra: '#e9f3f7' },
  { id: 'gris',         nombre: 'Sol gris',         color: '#16191c', opacidad: 0.8,  muestra: '#2a2e33' },
  { id: 'verde',        nombre: 'Sol verde G-15',   color: '#24331f', opacidad: 0.82, muestra: '#3b4d33' },
  { id: 'degradado',    nombre: 'Degradado café',   color: '#ffffff', opacidad: 1,    muestra: 'linear-gradient(#4a2a15, #c9a07c)' },
  { id: 'espejo',       nombre: 'Espejo azul',      color: '#3a7bff', opacidad: 0.92, muestra: 'linear-gradient(135deg, #2b5fd9, #9be7ff, #c86bff)' },
  { id: 'foto',         nombre: 'Fotocromática',    color: '#1b1d20', opacidad: 0.15, muestra: 'linear-gradient(90deg, #e9f3f7, #2a2e33)' }
];

// ============================================================
// Contorno 2D de la mica (lado derecho, centrado en su propio centro)
// Devuelve un arreglo de Vector2 que forma una curva cerrada.
// ============================================================
const potenciaConSigno = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);

export function contornoMica(modelo, n = 72) {
  const { a, b, forma } = modelo;
  const puntos = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const c = Math.cos(t), s = Math.sin(t);
    let x, y;
    switch (forma) {
      case 'redondo':
        x = a * c; y = b * s;
        break;
      case 'aviador': // gota: arriba plano, abajo cae hacia la nariz (lado -X)
        x = a * c; y = b * s;
        if (s > 0) y *= 0.82;
        else y *= 1.08 + 0.28 * Math.max(0, -c);
        break;
      case 'wayfarer': // trapecio redondeado (superelipse n = 5)
        x = a * potenciaConSigno(c, 2 / 5);
        y = b * potenciaConSigno(s, 2 / 5);
        x *= 1 + 0.07 * s;
        if (c > 0 && s > 0) y += 0.25 * c * s;
        break;
      case 'gatito': // superelipse n = 3 con esquina exterior elevada
        x = a * potenciaConSigno(c, 2 / 3);
        y = b * potenciaConSigno(s, 2 / 3);
        if (c > 0 && s > 0) y += 0.85 * c * c * s;
        if (s < 0) x *= 1 - 0.12 * (-s);
        break;
      default: // rectangular (superelipse n = 6)
        x = a * potenciaConSigno(c, 2 / 6);
        y = b * potenciaConSigno(s, 2 / 6);
    }
    puntos.push(new THREE.Vector2(x, y));
  }
  return puntos;
}

// ============================================================
// Texturas procedurales (se dibujan en un canvas 2D)
// ============================================================
let texturaCareyCache = null;
function texturaCarey() {
  if (texturaCareyCache) return texturaCareyCache;
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = 512;
  const ctx = lienzo.getContext('2d');
  ctx.fillStyle = '#2a1205';
  ctx.fillRect(0, 0, 512, 512);
  // generador pseudoaleatorio con semilla: el patrón siempre sale igual
  let semilla = 7;
  const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) {
    const x = azar() * 512, y = azar() * 512, r = 10 + azar() * 46;
    const claro = azar() > 0.35;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, claro ? 'rgba(196,118,38,0.55)' : 'rgba(18,7,2,0.6)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.4 + azar() * 0.5), azar() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(lienzo);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.18, 0.18);
  texturaCareyCache = tex;
  return tex;
}

let texturaDegradadoCache = null;
function texturaDegradado() {
  if (texturaDegradadoCache) return texturaDegradadoCache;
  const lienzo = document.createElement('canvas');
  lienzo.width = 32; lienzo.height = 256;
  const ctx = lienzo.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(60,32,16,0.93)');
  g.addColorStop(0.45, 'rgba(90,54,30,0.6)');
  g.addColorStop(1, 'rgba(140,96,60,0.08)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(lienzo);
  tex.colorSpace = THREE.SRGBColorSpace;
  texturaDegradadoCache = tex;
  return tex;
}

// ============================================================
// Materiales: se modifican en vivo sin reconstruir la geometría
// ============================================================
export function aplicarColorArmazon(material, colorId) {
  const c = COLORES[colorId];
  material.map = c.textura ? texturaCarey() : null;
  material.color.set(c.textura ? '#ffffff' : c.hex);
  material.metalness = c.metal ? 1 : 0;
  material.roughness = c.rugosidad;
  material.clearcoat = c.metal ? 0 : 1;         // capa de barniz del acetato
  material.clearcoatRoughness = 0.08;
  material.transparent = !!c.transparente;
  material.opacity = c.transparente ? 0.55 : 1;
  material.envMapIntensity = c.metal ? 1.3 : 1;
  material.needsUpdate = true;
}

export function aplicarMica(material, micaId) {
  const m = MICAS.find(x => x.id === micaId) || MICAS[0];
  material.map = null;
  material.metalness = 0;
  material.iridescence = 0;
  material.roughness = 0.03;
  material.clearcoat = 1;
  material.clearcoatRoughness = 0.02;
  material.envMapIntensity = 1.6;
  material.color.set(m.color);
  material.opacity = m.opacidad;
  if (m.id === 'degradado') {
    material.map = texturaDegradado();
  }
  if (m.id === 'espejo') {
    material.metalness = 0.85;
    material.roughness = 0.06;
    material.iridescence = 1;             // reflejo tornasol
    material.iridescenceIOR = 1.6;
    material.iridescenceThicknessRange = [250, 650];
  }
  material.userData.micaId = m.id;
  material.needsUpdate = true;
}

// Mica fotocromática: se oscurece y aclara con el tiempo (animación por tiempo)
export function actualizarFotocromatica(material, tiempo, sol) {
  if (material.userData.micaId !== 'foto') return;
  const nivel = 0.5 + 0.5 * Math.sin(tiempo * 0.7);   // 0 → claro, 1 → oscuro
  material.opacity = 0.12 + 0.7 * nivel * sol;
}

// Ajusta las coordenadas UV de la mica al rango 0..1 (para el degradado)
function normalizarUV(geometria) {
  geometria.computeBoundingBox();
  const { min, max } = geometria.boundingBox;
  const pos = geometria.attributes.position;
  const uv = geometria.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i,
      (pos.getX(i) - min.x) / (max.x - min.x),
      (pos.getY(i) - min.y) / (max.y - min.y));
  }
  uv.needsUpdate = true;
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ============================================================
// Construye un par de lentes 3D completo
// ============================================================
export function crearLentes(modelo, colorId, micaId) {
  const esMetal = modelo.tipo === 'metal';
  const { a, b, puenteAncho, grosor } = modelo;

  // --- Materiales (iluminación PBR: difusa + especular + reflejos del entorno) ---
  const matArmazon = new THREE.MeshPhysicalMaterial();
  aplicarColorArmazon(matArmazon, colorId);

  const matMica = new THREE.MeshPhysicalMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: false
  });
  aplicarMica(matMica, micaId);

  const matDetalle = new THREE.MeshStandardMaterial({
    color: esMetal ? 0x121212 : 0xc9ccd1,
    metalness: esMetal ? 0 : 1,
    roughness: esMetal ? 0.4 : 0.25
  });
  const matSilicon = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, transparent: true, opacity: 0.55, roughness: 0.25, clearcoat: 1
  });

  // --- Medidas a partir del contorno ---
  const contorno = contornoMica(modelo);
  const xs = contorno.map(p => p.x), ys = contorno.map(p => p.y);
  const xMax = Math.max(...xs), xMin = Math.min(...xs), yMax = Math.max(...ys);
  const cx = a + puenteAncho / 2 + grosor;    // centro de la mica derecha
  const curvatura = 0.08;                       // envolvente de la cara (radianes)

  // ================= LADO DERECHO =================
  const lado = new THREE.Group();
  lado.name = 'ladoDerecho';

  const frente = new THREE.Group();
  frente.position.set(cx, 0, 0);
  frente.rotation.y = curvatura;               // ROTACIÓN: el aro sigue la curva de la cara
  lado.add(frente);

  // Mica
  const geoMica = new THREE.ShapeGeometry(new THREE.Shape(contorno), 12);
  normalizarUV(geoMica);
  const mica = new THREE.Mesh(geoMica, matMica);
  mica.renderOrder = 2;
  frente.add(mica);

  // Aro
  let aro;
  if (esMetal) {
    // Alambre: un tubo que recorre el contorno
    const curva = new THREE.CatmullRomCurve3(contorno.map(p => V(p.x, p.y, 0)), true);
    aro = new THREE.Mesh(new THREE.TubeGeometry(curva, 180, grosor, 10, true), matArmazon);
  } else {
    // Acetato: figura con hueco, extruida y biselada
    const exterior = contorno.map(p => {
      const extra = modelo.cejaGruesa ? 1 + 0.9 * Math.max(0, p.y / b) : 1;
      return p.clone().multiplyScalar(1 + (grosor * extra) / p.length());
    });
    const forma = new THREE.Shape(exterior);
    forma.holes.push(new THREE.Path(contorno));
    const geo = new THREE.ExtrudeGeometry(forma, {
      depth: 0.42, bevelEnabled: true, bevelThickness: 0.07,
      bevelSize: 0.06, bevelSegments: 3, curveSegments: 4
    });
    geo.translate(0, 0, -0.21);
    aro = new THREE.Mesh(geo, matArmazon);
  }
  aro.castShadow = true;
  frente.add(aro);

  // Bisagra
  const xh = cx + xMax + (esMetal ? grosor * 0.5 : grosor) - 0.05;
  const yh = yMax * (esMetal ? 0.55 : 0.5);
  const zh = -0.35 - curvatura * xMax;
  const bisagra = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, esMetal ? 0.35 : 0.6, 0.8),
    esMetal ? matArmazon : matDetalle);
  bisagra.position.set(xh, yh, zh);
  lado.add(bisagra);

  // Patilla (brazo que va hacia la oreja)
  const puntosPatilla = [
    V(xh + 0.05, yh, zh - 0.2),
    V(xh + 0.3, yh, zh - 3),
    V(xh + 0.55, yh - 0.1, zh - 8.5),
    V(xh + 0.6, yh - 0.7, zh - 11.3),
    V(xh + 0.45, yh - 2.0, zh - 12.8),
    V(xh + 0.25, yh - 3.3, zh - 13.4)
  ];
  const patilla = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntosPatilla), 80, esMetal ? 0.085 : 0.19, 8, false),
    matArmazon);
  patilla.castShadow = true;
  lado.add(patilla);

  if (esMetal) {
    // Terminal de plástico en la punta de la patilla
    const terminal = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntosPatilla.slice(2)), 40, 0.16, 8, false),
      matDetalle);
    lado.add(terminal);

    // Plaqueta nasal de silicón + su brazo
    const posPlaqueta = V(cx + xMin + 0.4, -b * 0.45, -0.75);
    const plaqueta = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), matSilicon);
    plaqueta.scale.set(0.35, 1, 0.7);          // ESCALADO no uniforme: aplana la esfera
    plaqueta.rotation.y = 0.5;
    plaqueta.position.copy(posPlaqueta);
    lado.add(plaqueta);

    const brazo = new THREE.Mesh(new THREE.TubeGeometry(
      new THREE.QuadraticBezierCurve3(V(cx + xMin + 0.05, -b * 0.1, 0.1), V(cx + xMin + 0.1, -b * 0.35, -0.4), posPlaqueta),
      20, 0.04, 6, false), matArmazon);
    lado.add(brazo);
  }

  // ================= LADO IZQUIERDO = ESPEJO del derecho =================
  const ladoIzq = lado.clone();
  ladoIzq.name = 'ladoIzquierdo';
  ladoIzq.scale.x = -1;                         // TRANSFORMACIÓN ESPEJO en X

  // ================= PUENTE (centro) =================
  const grupo = new THREE.Group();
  grupo.name = modelo.id;
  grupo.add(lado, ladoIzq);

  const xi = cx + xMin + (esMetal ? 0.02 : -0.15);   // borde interno de la mica
  const yP = b * (esMetal ? 0.3 : 0.35);
  const alturaArco = modelo.forma === 'redondo' ? 1.0 : 0.55;
  const curvaPuente = new THREE.QuadraticBezierCurve3(V(-xi, yP, 0.1), V(0, yP + alturaArco, 0.35), V(xi, yP, 0.1));
  const puente = new THREE.Mesh(
    new THREE.TubeGeometry(curvaPuente, 40, esMetal ? grosor * 0.95 : 0.3, 10, false), matArmazon);
  grupo.add(puente);

  if (modelo.forma === 'aviador') {
    // Doble puente superior
    const xs2 = cx - a * 0.45;
    const barra = new THREE.Mesh(new THREE.TubeGeometry(
      new THREE.QuadraticBezierCurve3(V(-xs2, yMax * 0.92, 0.05), V(0, yMax * 0.92 + 0.15, 0.25), V(xs2, yMax * 0.92, 0.05)),
      40, 0.08, 8, false), matArmazon);
    grupo.add(barra);
  }

  grupo.traverse(o => { if (o.isMesh) o.castShadow = true; });
  grupo.userData = { matArmazon, matMica, matDetalle, matSilicon, modelo };
  return grupo;
}

// Libera la memoria de GPU de unos lentes que ya no se usan
export function liberarLentes(grupo) {
  grupo.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
  const { matArmazon, matMica, matDetalle, matSilicon } = grupo.userData;
  [matArmazon, matMica, matDetalle, matSilicon].forEach(m => m && m.dispose());
}
