// ============================================================
// interfaz.js · HUD 2D (DOM + Canvas 2D): catálogo, opciones,
// radar facial, foto, avisos y recomendaciones
// ============================================================
import { contornoMica, COLORES, MICAS } from './lentes.js';

const $ = (id) => document.getElementById(id);
export const formatoPrecio = (p) => `$${p.toLocaleString('es-MX')} MXN`;

// ---------- Catálogo con miniaturas dibujadas en Canvas 2D ----------
export function construirCatalogo(modelos, alElegir) {
  const cont = $('catalogo');
  cont.innerHTML = '';
  modelos.forEach((m, i) => {
    const btn = document.createElement('button');
    btn.className = 'tarjeta-modelo';
    btn.dataset.indice = i;
    const lienzo = document.createElement('canvas');
    lienzo.width = 220; lienzo.height = 96;
    dibujarMiniatura(lienzo, m);
    btn.appendChild(lienzo);
    btn.insertAdjacentHTML('beforeend',
      `<span class="nombre">${i + 1}. ${m.nombre}</span><span class="precio">${formatoPrecio(m.precio)}</span>`);
    btn.addEventListener('click', () => alElegir(i));
    cont.appendChild(btn);
  });
}

function dibujarMiniatura(lienzo, modelo) {
  const ctx = lienzo.getContext('2d');
  const contorno = contornoMica(modelo, 60);
  const cx = modelo.a + modelo.puenteAncho / 2 + modelo.grosor;
  const escala = lienzo.width / 16;                 // ~16 cm caben en el ancho
  ctx.save();
  ctx.translate(lienzo.width / 2, lienzo.height / 2);
  ctx.scale(escala, -escala);                       // invertimos Y como en 3D
  ctx.lineJoin = 'round';
  ctx.lineWidth = modelo.tipo === 'metal' ? 0.18 : 0.5;
  ctx.strokeStyle = COLORES[modelo.colores[0]].hex;
  if (modelo.colores[0] === 'cristal') ctx.strokeStyle = '#9fb3bf';
  for (const lado of [1, -1]) {
    ctx.beginPath();
    contorno.forEach((p, k) => {
      const x = lado * (cx + p.x), y = p.y;
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = 'rgba(170, 205, 225, 0.25)';
    ctx.fill();
    ctx.stroke();
  }
  // puente
  const xi = cx - modelo.a;
  ctx.beginPath();
  ctx.moveTo(-xi, modelo.b * 0.3);
  ctx.quadraticCurveTo(0, modelo.b * 0.3 + 0.9, xi, modelo.b * 0.3);
  ctx.stroke();
  ctx.restore();
}

export function marcarCatalogo(indice) {
  document.querySelectorAll('.tarjeta-modelo').forEach(b =>
    b.classList.toggle('activo', Number(b.dataset.indice) === indice));
  const activo = document.querySelector('.tarjeta-modelo.activo');
  if (activo) activo.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
}

// ---------- Chips de colores y micas ----------
export function construirColores(ids, actual, alElegir) {
  const cont = $('colores');
  cont.innerHTML = '';
  ids.forEach(id => {
    const c = COLORES[id];
    const chip = document.createElement('button');
    chip.className = 'chip' + (id === actual ? ' activo' : '');
    chip.title = c.nombre;
    chip.style.background = c.textura
      ? 'radial-gradient(circle at 30% 30%, #c47626, #2a1205 70%)'
      : (c.transparente ? 'rgba(223,232,238,0.5)' : c.hex);
    chip.addEventListener('click', () => alElegir(id));
    cont.appendChild(chip);
  });
}

export function construirMicas(actual, alElegir) {
  const cont = $('micas');
  cont.innerHTML = '';
  MICAS.forEach(m => {
    const chip = document.createElement('button');
    chip.className = 'chip' + (m.id === actual ? ' activo' : '');
    chip.title = m.nombre;
    chip.style.background = m.muestra;
    chip.addEventListener('click', () => alElegir(m.id));
    cont.appendChild(chip);
  });
}

export function actualizarFicha(modelo, colorId, micaId) {
  $('fichaNombre').textContent = modelo.nombre;
  const mica = MICAS.find(m => m.id === micaId);
  $('fichaDetalle').textContent = `${COLORES[colorId].nombre} · Mica ${mica.nombre.toLowerCase()} · ${modelo.descripcion}`;
  $('fichaPrecio').textContent = formatoPrecio(modelo.precio);
}

// ---------- Avisos y carga ----------
let temporizadorAviso = null;
export function aviso(texto, ms = 2200) {
  const el = $('aviso');
  el.textContent = texto;
  el.classList.remove('oculto');
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => el.classList.add('oculto'), ms);
}
export function mostrarCarga(texto) {
  $('textoCarga').textContent = texto;
  $('cargando').classList.remove('oculto');
}
export function ocultarCarga() { $('cargando').classList.add('oculto'); }

// ---------- Radar facial (Canvas 2D) ----------
const CLAVE = [33, 263, 168, 10, 152];
export function dibujarRadar(puntos) {
  const lienzo = $('radar');
  const ctx = lienzo.getContext('2d');
  const W = lienzo.width, H = lienzo.height;
  ctx.clearRect(0, 0, W, H);
  // marco tipo escáner
  ctx.strokeStyle = 'rgba(224,179,84,0.5)';
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, W - 12, H - 12);
  $('estadoRadar').textContent = puntos ? 'Rostro detectado ✓' : 'Buscando rostro…';
  if (!puntos) return;
  // encuadre: caja que contiene los puntos
  let minX = 1, maxX = 0, minY = 1, maxY = 0;
  for (const p of puntos) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const escala = Math.min((W - 30) / (maxX - minX), (H - 30) / (maxY - minY));
  const mapX = (x) => W - (W / 2 + (x - (minX + maxX) / 2) * escala);   // espejo
  const mapY = (y) => H / 2 + (y - (minY + maxY) / 2) * escala;
  ctx.fillStyle = 'rgba(120, 230, 170, 0.8)';
  for (let i = 0; i < puntos.length; i += 2) {
    ctx.fillRect(mapX(puntos[i].x) - 1, mapY(puntos[i].y) - 1, 2, 2);
  }
  ctx.fillStyle = '#e0b354';
  for (const i of CLAVE) {
    ctx.beginPath();
    ctx.arc(mapX(puntos[i].x), mapY(puntos[i].y), 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------- Foto: composición 2D del video + la escena 3D ----------
export function componerFoto(lienzo3d, video, modoAR, modelo) {
  const c = document.createElement('canvas');
  c.width = lienzo3d.width;
  c.height = lienzo3d.height;
  const ctx = c.getContext('2d');

  if (modoAR) {
    ctx.save();
    ctx.translate(c.width, 0);
    ctx.scale(-1, 1);                                    // ESPEJO igual que en pantalla
    const s = Math.max(c.width / video.videoWidth, c.height / video.videoHeight);
    const w = video.videoWidth * s, h = video.videoHeight * s;
    ctx.drawImage(video, (c.width - w) / 2, (c.height - h) / 2, w, h);
    ctx.drawImage(lienzo3d, 0, 0);
    ctx.restore();
  } else {
    ctx.drawImage(lienzo3d, 0, 0);
  }

  // Etiqueta inferior con SESGADO (transformación 2D de cizalla)
  const u = c.width / 400;                               // unidad relativa
  ctx.save();
  ctx.translate(20 * u, c.height - 60 * u);
  ctx.transform(1, 0, -0.25, 1, 0, 0);
  ctx.fillStyle = 'rgba(20, 18, 14, 0.78)';
  ctx.fillRect(0, 0, 220 * u, 42 * u);
  ctx.fillStyle = '#e0b354';
  ctx.fillRect(0, 0, 6 * u, 42 * u);
  ctx.restore();
  ctx.fillStyle = '#f4f1ea';
  ctx.font = `bold ${13 * u}px Segoe UI, sans-serif`;
  ctx.fillText('ÓPTICA VISIÓN 3D', 24 * u, c.height - 42 * u);
  ctx.font = `${11 * u}px Segoe UI, sans-serif`;
  ctx.fillText(`${modelo.nombre} · ${formatoPrecio(modelo.precio)}`, 24 * u, c.height - 26 * u);

  return c.toDataURL('image/png');
}

export function mostrarFoto(dataURL) {
  $('imgFoto').src = dataURL;
  $('btnDescargar').href = dataURL;
  $('modalFoto').classList.remove('oculto');
}

// ---------- Recomendación según la forma del rostro ----------
export function mostrarRecomendacion(rec, modelos, alProbar) {
  const panel = $('panelRecomendacion');
  const nombres = rec.modelos.map(id => modelos.find(m => m.id === id));
  panel.innerHTML = `
    <h3>${rec.titulo}</h3>
    <p>${rec.texto}<br><em>Estimación aproximada a partir de las proporciones de tu cara.</em></p>
    <div class="fila-botones">
      ${nombres.map(m => `<button class="btn-principal" data-id="${m.id}">Probar ${m.nombre}</button>`).join('')}
    </div>
    <button class="btn-secundario" data-cerrar>Cerrar</button>`;
  panel.querySelectorAll('[data-id]').forEach(b =>
    b.addEventListener('click', () => { alProbar(b.dataset.id); panel.classList.add('oculto'); }));
  panel.querySelector('[data-cerrar]').addEventListener('click', () => panel.classList.add('oculto'));
  panel.classList.remove('oculto');
}

// ---------- Cambios visuales al cambiar de modo ----------
export function modoCambiado(modo) {
  $('pantallaInicio').classList.add('oculto');
  $('cajaRadar').classList.toggle('oculto', modo !== 'ar');
  $('btnModo').textContent = modo === 'ar' ? '🧑' : '📷';
  $('btnModo').title = modo === 'ar' ? 'Ver en el maniquí (Espacio)' : 'Probar con mi cámara (Espacio)';
}

// ---------- Botones y controles ----------
export function conectarEventos(h) {
  $('btnIniciarCamara').addEventListener('click', h.alUsarCamara);
  $('btnIniciarManiqui').addEventListener('click', h.alUsarManiqui);
  $('btnModo').addEventListener('click', h.alCambiarModo);
  $('btnFoto').addEventListener('click', h.alTomarFoto);
  $('btnAnalizar').addEventListener('click', h.alAnalizar);
  $('btnLuz').addEventListener('click', h.alCambiarLuz);
  $('btnAjustes').addEventListener('click', () => {
    $('panelAjustes').classList.toggle('oculto');
    $('btnAjustes').classList.toggle('activo');
  });
  $('rangoTalla').addEventListener('input', e => h.alCambiarTalla(e.target.value / 100));
  $('rangoAltura').addEventListener('input', e => h.alCambiarAltura(e.target.value / 10));
  $('btnAyuda').addEventListener('click', () => $('modalAyuda').classList.remove('oculto'));
  $('btnCerrarAyuda').addEventListener('click', () => $('modalAyuda').classList.add('oculto'));
  $('btnCerrarFoto').addEventListener('click', () => $('modalFoto').classList.add('oculto'));
}

export function mostrarAjustes(talla, altura, nombreLuz) {
  $('valTalla').textContent = `${Math.round(talla * 100)}%`;
  $('valAltura').textContent = `${altura.toFixed(1)} cm`;
  $('rangoTalla').value = Math.round(talla * 100);
  $('rangoAltura').value = Math.round(altura * 10);
  $('valLuz').textContent = nombreLuz;
}
