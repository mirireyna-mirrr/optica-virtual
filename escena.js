// ============================================================
// escena.js · Contexto gráfico: renderizador, cámaras, luces y tienda
// ============================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { crearManiqui } from './maniqui.js';
import { MODELOS, crearLentes } from './lentes.js';

// Ambientes de iluminación que el usuario puede elegir
export const PRESETS_LUZ = [
  { nombre: 'Tienda',     clave: 0xffffff, intensidad: 2.4, relleno: 0xffe2c4, ambiente: 0.35, exposicion: 1.0,  sol: 0.6 },
  { nombre: 'Cálida',     clave: 0xffc27a, intensidad: 2.2, relleno: 0xff9f5a, ambiente: 0.3,  exposicion: 0.95, sol: 0.4 },
  { nombre: 'Oficina',    clave: 0xd6e6ff, intensidad: 2.6, relleno: 0xc4d8ff, ambiente: 0.45, exposicion: 1.05, sol: 0.3 },
  { nombre: 'Exterior',   clave: 0xfff4dc, intensidad: 4.0, relleno: 0x9cc7ff, ambiente: 0.6,  exposicion: 1.15, sol: 1.0 }
];

export function crearEscena(lienzo) {
  // ---------- Renderizador WebGL ----------
  const renderer = new THREE.WebGLRenderer({
    canvas: lienzo, antialias: true, alpha: true, preserveDrawingBuffer: true
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const escena = new THREE.Scene();

  // Mapa de entorno: da reflejos realistas a metal y micas
  const pmrem = new THREE.PMREMGenerator(renderer);
  escena.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  const fondoTienda = new THREE.Color('#d9d2c7');
  const niebla = new THREE.Fog(0xd9d2c7, 140, 280);

  // ---------- Cámaras ----------
  // 1) Ortográfica para la realidad aumentada: 1 unidad = 1 píxel de pantalla
  const camaraAR = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10000);
  camaraAR.position.set(0, 0, 3000);

  // 2) Perspectiva orbital para el maniquí
  const camaraTienda = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 1, 2000);
  camaraTienda.position.set(22, 4, 62);
  const controles = new OrbitControls(camaraTienda, lienzo);
  controles.target.set(0, -3, 0);
  controles.enableDamping = true;
  controles.dampingFactor = 0.08;
  controles.enablePan = false;
  controles.minDistance = 22;
  controles.maxDistance = 110;
  controles.maxPolarAngle = Math.PI * 0.62;
  controles.rotateSpeed = 0.8;   // sensibilidad de la cámara

  // ---------- Luces (modelo de iluminación) ----------
  const luzAmbiental = new THREE.AmbientLight(0xffffff, 0.35);        // ambiental
  const luzClave = new THREE.DirectionalLight(0xffffff, 2.4);          // difusa + especular principal
  luzClave.shadow.mapSize.set(1024, 1024);
  Object.assign(luzClave.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 250 });
  luzClave.shadow.bias = -0.0005;
  const luzRelleno = new THREE.PointLight(0xffe2c4, 1.4, 0, 0);       // puntual de relleno
  const luzContra = new THREE.DirectionalLight(0xbfd8ff, 1.0);         // contraluz (brillo en bordes)
  escena.add(luzAmbiental, luzClave, luzRelleno, luzContra);

  // ---------- Tienda (solo visible en modo maniquí) ----------
  const tienda = new THREE.Group();
  tienda.name = 'tienda';
  escena.add(tienda);

  const mostrador = new THREE.Mesh(
    new THREE.BoxGeometry(140, 3, 70),
    new THREE.MeshPhysicalMaterial({ map: texturaMadera(), roughness: 0.35, clearcoat: 0.5 }));
  mostrador.position.set(0, -25.5, -5);
  mostrador.receiveShadow = true;
  tienda.add(mostrador);

  const pared = new THREE.Mesh(
    new THREE.PlaneGeometry(320, 200),
    new THREE.MeshStandardMaterial({ color: 0xe8e1d6, roughness: 0.9 }));
  pared.position.set(0, 20, -50);
  pared.receiveShadow = true;
  tienda.add(pared);

  const repisa = new THREE.Mesh(
    new THREE.BoxGeometry(110, 1, 10),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));
  repisa.position.set(0, 6, -44);
  repisa.receiveShadow = true;
  tienda.add(repisa);

  // Exhibición: un par de cada modelo sobre la repisa
  MODELOS.forEach((m, i) => {
    const exhibido = crearLentes(m, m.colores[0], 'transparente');
    exhibido.position.set(-36 + i * 18, 9.7, -38);
    exhibido.rotation.x = -0.08;
    tienda.add(exhibido);
  });

  // Letrero con textura generada en canvas 2D
  const letrero = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 12),
    new THREE.MeshStandardMaterial({ map: texturaLetrero(), transparent: true, roughness: 0.6 }));
  letrero.position.set(0, 30, -49.5);
  tienda.add(letrero);

  const { grupo: maniqui, ancla: anclaManiqui } = crearManiqui();
  tienda.add(maniqui);

  // ---------- Ajustes por modo ----------
  function configurarLuces(modo) {
    const W = window.innerWidth, H = window.innerHeight;
    if (modo === 'ar') {
      // En AR la escena está en píxeles: las luces se colocan a esa escala
      luzClave.position.set(W * 0.25, H * 0.5, 1500);
      luzRelleno.position.set(-W * 0.4, 0, 1200);
      luzContra.position.set(0, H, -800);
      luzClave.castShadow = false;
    } else {
      luzClave.position.set(35, 60, 55);
      luzRelleno.position.set(-40, 10, 40);
      luzContra.position.set(-20, 30, -40);
      luzClave.castShadow = true;
    }
  }

  function aplicarPresetLuz(p) {
    luzClave.color.setHex(p.clave);
    luzClave.intensity = p.intensidad;
    luzRelleno.color.setHex(p.relleno);
    luzAmbiental.intensity = p.ambiente;
    renderer.toneMappingExposure = p.exposicion;
  }

  function ajustarTamano() {
    const W = window.innerWidth, H = window.innerHeight;
    renderer.setSize(W, H);
    camaraAR.left = -W / 2; camaraAR.right = W / 2;
    camaraAR.top = H / 2;   camaraAR.bottom = -H / 2;
    camaraAR.updateProjectionMatrix();
    camaraTienda.aspect = W / H;
    camaraTienda.updateProjectionMatrix();
  }
  ajustarTamano();

  return {
    renderer, escena, camaraAR, camaraTienda, controles,
    tienda, maniqui, anclaManiqui, fondoTienda, niebla,
    configurarLuces, aplicarPresetLuz, ajustarTamano
  };
}

// ---------- Texturas 2D procedurales ----------
function texturaMadera() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#7a4a28';
  ctx.fillRect(0, 0, 1024, 256);
  for (let y = 0; y < 256; y += 2) {
    const tono = 90 + Math.sin(y * 0.15) * 18 + Math.sin(y * 0.031) * 22;
    ctx.strokeStyle = `rgba(${tono + 40}, ${tono * 0.6}, ${tono * 0.3}, 0.35)`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 1024; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.01 + y * 0.05) * 3);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function texturaLetrero() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 205;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2a2622';
  ctx.font = 'bold 110px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('ÓPTICA VISIÓN 3D', 512, 120);
  ctx.fillStyle = '#b98a2a';
  ctx.font = '40px Georgia, serif';
  ctx.fillText('— probador virtual —', 512, 180);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
