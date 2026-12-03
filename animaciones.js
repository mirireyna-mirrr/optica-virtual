// ============================================================
// animaciones.js · Interpolación y transición al cambiar de modelo
// ============================================================
import * as THREE from 'three';

// Funciones de suavizado (easing): reciben t en 0..1
export const suavizar = {
  salidaRebote: (t) => {           // easeOutBack: se pasa un poco y regresa
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  entradaSalida: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
};

// Transición: los lentes nuevos aparecen girando, escalando y con un sesgado que se amortigua
export class Transicion {
  constructor(duracion = 0.6) {
    this.duracion = duracion;
    this.tiempo = duracion;           // empieza terminada
    this.matriz = new THREE.Matrix4();
    this._giro = new THREE.Matrix4();
    this._sesgo = new THREE.Matrix4();
    this._escala = new THREE.Matrix4();
  }

  iniciar() { this.tiempo = 0; }

  // Devuelve la matriz de transformación para este fotograma
  actualizar(dt) {
    this.tiempo = Math.min(this.tiempo + dt, this.duracion);
    const t = this.tiempo / this.duracion;                   // progreso 0..1

    const escala = Math.max(0.0001, suavizar.salidaRebote(t));
    const giro = (1 - suavizar.entradaSalida(t)) * -Math.PI / 2;
    const sesgo = 0.35 * Math.sin(t * Math.PI * 3) * (1 - t);   // oscila y se apaga

    this._giro.makeRotationY(giro);                          // ROTACIÓN
    this._sesgo.makeShear(sesgo, 0, 0, 0, 0, 0);             // SESGADO (x depende de y)
    this._escala.makeScale(escala, escala, escala);          // ESCALADO
    // M = Giro · Sesgo · Escala
    return this.matriz.copy(this._giro).multiply(this._sesgo).multiply(this._escala);
  }
}
