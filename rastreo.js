// ============================================================
// rastreo.js · Cámara web + detección facial con MediaPipe
// MediaPipe Face Landmarker entrega 478 puntos 3D del rostro.
// ============================================================
import * as THREE from 'three';

const URL_VISION = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3';
const URL_MODELO = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

// Distancia promedio entre las esquinas externas de los ojos (cm)
export const DIST_OJOS_CM = 9.0;

// Índices de puntos que usamos
export const PUNTOS = {
  ojoDerecho: 33, ojoIzquierdo: 263, entrecejo: 168,
  frente: 10, menton: 152, mejillaDer: 234, mejillaIzq: 454,
  mandibulaDer: 172, mandibulaIzq: 397, sienDer: 54, sienIzq: 284
};

export class RastreadorFacial {
  constructor(video) {
    this.video = video;
    this.detector = null;
    this.puntos = null;
    this.camaraLista = false;
    this.ultimoTiempoVideo = -1;
  }

  // Pide permiso y enciende la cámara frontal
  async iniciarCamara() {
    const flujo = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false
    });
    this.video.srcObject = flujo;
    await this.video.play();
    this.camaraLista = true;
  }

  // Descarga el modelo de IA (solo la primera vez)
  async cargarModelo() {
    const modulo = await import(URL_VISION);
    const vision = modulo.default ?? modulo;
    const { FaceLandmarker, FilesetResolver } = vision;
    const archivos = await FilesetResolver.forVisionTasks(URL_VISION + '/wasm');
    const opciones = (delegado) => ({
      baseOptions: { modelAssetPath: URL_MODELO, delegate: delegado },
      runningMode: 'VIDEO',
      numFaces: 1
    });
    try {
      this.detector = await FaceLandmarker.createFromOptions(archivos, opciones('GPU'));
    } catch (e) {
      console.warn('GPU no disponible, se usa CPU', e);
      this.detector = await FaceLandmarker.createFromOptions(archivos, opciones('CPU'));
    }
  }

  // Analiza el cuadro actual del video y devuelve los puntos (o null)
  detectar() {
    if (!this.detector || this.video.readyState < 2) return null;
    if (this.video.currentTime === this.ultimoTiempoVideo) return this.puntos;
    this.ultimoTiempoVideo = this.video.currentTime;
    const resultado = this.detector.detectForVideo(this.video, performance.now());
    this.puntos = resultado.faceLandmarks && resultado.faceLandmarks.length
      ? resultado.faceLandmarks[0] : null;
    return this.puntos;
  }
}

// ============================================================
// Convierte los puntos normalizados (0..1) a coordenadas de la escena
// (píxeles, origen al centro, Y hacia arriba, Z hacia la cámara) y
// calcula posición, orientación y escala de la cabeza.
// ============================================================
export function calcularPose(puntos, W, H, anchoVideo, altoVideo) {
  // El video se muestra con object-fit: cover → misma escala y recorte
  const s = Math.max(W / anchoVideo, H / altoVideo);
  const ox = (W - anchoVideo * s) / 2;
  const oy = (H - altoVideo * s) / 2;
  const P = (i) => new THREE.Vector3(
    puntos[i].x * anchoVideo * s + ox - W / 2,
    H / 2 - (puntos[i].y * altoVideo * s + oy),
    -puntos[i].z * anchoVideo * s
  );

  const ojoDer = P(PUNTOS.ojoDerecho), ojoIzq = P(PUNTOS.ojoIzquierdo);
  const entrecejo = P(PUNTOS.entrecejo);
  const frente = P(PUNTOS.frente), menton = P(PUNTOS.menton);

  // Eje X: de un ojo al otro
  const ejeX = ojoIzq.clone().sub(ojoDer);
  const distOjos = ejeX.length();
  ejeX.normalize();
  // Eje Y: del mentón a la frente, hecho perpendicular a X (Gram-Schmidt)
  const arriba = frente.sub(menton);
  const ejeY = arriba.sub(ejeX.clone().multiplyScalar(arriba.dot(ejeX))).normalize();
  // Eje Z: producto cruz → hacia afuera de la cara
  const ejeZ = new THREE.Vector3().crossVectors(ejeX, ejeY);

  const rotacion = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(ejeX, ejeY, ejeZ));

  return { posicion: entrecejo, rotacion, pxPorCm: distOjos / DIST_OJOS_CM };
}

// ============================================================
// Medidas del rostro para estimar su forma
// ============================================================
export function medirRostro(puntos, anchoVideo, altoVideo) {
  const d = (i, j) => Math.hypot(
    (puntos[i].x - puntos[j].x) * anchoVideo,
    (puntos[i].y - puntos[j].y) * altoVideo);
  const ancho = d(PUNTOS.mejillaDer, PUNTOS.mejillaIzq);
  return {
    proporcion: d(PUNTOS.frente, PUNTOS.menton) / ancho,
    mandibula: d(PUNTOS.mandibulaDer, PUNTOS.mandibulaIzq) / ancho,
    frente: d(PUNTOS.sienDer, PUNTOS.sienIzq) / ancho
  };
}

export const RECOMENDACIONES = {
  alargado: { titulo: 'Rostro alargado', texto: 'Los armazones altos y anchos equilibran la longitud de tu cara.', modelos: ['aviador', 'wayfarer'] },
  cuadrado: { titulo: 'Rostro cuadrado', texto: 'Las formas curvas suavizan una mandíbula marcada.', modelos: ['redondo', 'gatito'] },
  redondo:  { titulo: 'Rostro redondo',  texto: 'Los armazones angulares dan definición a los rasgos suaves.', modelos: ['wayfarer', 'rectangular'] },
  corazon:  { titulo: 'Rostro de corazón', texto: 'Los armazones más anchos abajo equilibran una frente amplia.', modelos: ['aviador', 'redondo'] },
  ovalado:  { titulo: 'Rostro ovalado',  texto: 'Tienes proporciones equilibradas: casi cualquier estilo te queda.', modelos: ['gatito', 'wayfarer'] }
};

export function clasificarRostro(m) {
  if (m.proporcion > 1.42) return 'alargado';
  if (m.mandibula > 0.86 && m.proporcion < 1.3) return 'cuadrado';
  if (m.proporcion < 1.22) return 'redondo';
  if (m.frente / m.mandibula > 1.18) return 'corazon';
  return 'ovalado';
}
