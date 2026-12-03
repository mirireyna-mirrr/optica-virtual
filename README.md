# Óptica Visión 3D — Probador virtual de lentes

Proyecto Final de Graficación. Aplicación web en **Three.js** con realidad aumentada:
la cámara detecta el rostro con **MediaPipe Face Landmarker** y coloca lentes 3D
que siguen la cabeza en tiempo real. También tiene un modo maniquí con cámara orbital.

## Estructura

```
optica-virtual/
├── index.html          → página, HUD 2D y mapa de importación de Three.js
├── css/estilos.css     → estilos del HUD
└── js/
    ├── main.js         → estado, eventos y ciclo de renderizado
    ├── escena.js       → renderizador, cámaras, luces, tienda
    ├── lentes.js       → catálogo y construcción procedural de los lentes
    ├── maniqui.js      → busto 3D procedural
    ├── rastreo.js      → cámara web, MediaPipe, pose y forma del rostro
    ├── animaciones.js  → easing y transición (rotación + sesgado + escala)
    └── interfaz.js     → catálogo, radar facial, foto y avisos (Canvas 2D)
```

## Probar en tu computadora

Los módulos de JavaScript no funcionan abriendo el archivo con doble clic.
Usa un servidor local, por ejemplo la extensión **Live Server** de VS Code
(clic derecho en `index.html` → *Open with Live Server*).
La cámara funciona en `localhost` sin problema.

## Publicar en GitHub Pages (para el código QR)

1. Crea un repositorio público en GitHub, por ejemplo `optica-virtual`.
2. Sube **el contenido** de esta carpeta (que `index.html` quede en la raíz).
3. En el repositorio: **Settings → Pages → Source: Deploy from a branch →
   Branch: `main` / `(root)` → Save**.
4. Espera 1–2 minutos. Tu enlace será:
   `https://TU-USUARIO.github.io/optica-virtual/`
5. Genera el QR con ese enlace (por ejemplo en qr-code-generator.com o con
   la opción "Crear código QR" de Chrome) y guárdalo como `.png`.

GitHub Pages usa HTTPS, que es obligatorio para que el celular permita la cámara.

## Controles

| Acción | Táctil / ratón | Teclado |
|---|---|---|
| Elegir armazón | Tocar en el catálogo | 1 – 5 |
| Color del armazón | Círculos "Armazón" | ← → |
| Tipo de mica | Círculos "Mica" | M |
| Foto | 📸 | F |
| Analizar rostro | 🔍 | R |
| Iluminación | 💡 | L |
| Altura del armazón | ⚙️ | ↑ ↓ |
| Cámara / maniquí | 📷 / 🧑 | Espacio |
| Girar / acercar maniquí | Arrastrar / pellizcar o rueda | — |
