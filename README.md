# Una misión para ti — Kimi to no Eien

Sorpresa de cumpleaños: búsqueda del tesoro con mapa, capítulos de manga, videos, fotos y canciones.
Sitio estático (HTML + CSS + JS), pensado para celular y listo para **GitHub Pages**.

```
cumpleanos/
├── index.html
├── config/destinations.js     ← lo único que tienes que editar
├── assets/
│   ├── css/    main.css · map.css · animations.css
│   ├── js/     app · navigation · missions · map · codes · storage
│   ├── images/ manga/ (portada + 6 páginas) · fotos/ (tus fotos) · icons/
│   ├── videos/ capitulo-1.mp4 … capitulo-6.mp4
│   └── audio/  cancion-1.mp3 … cancion-3.mp3
├── tools/generar-codigos.html ← crea los hashes de tus códigos
├── sw.js · manifest.webmanifest · 404.html
└── .github/workflows/pages.yml ← despliegue automático
```

## Cómo funciona el juego
1. Ella entra con la **contraseña**.
2. Ve la **pista** de la etapa actual y debe adivinar el lugar (si activas `revealWithClue`, también aparece su pin en el mapa).
3. En el lugar encuentra un **código** (nota, tarjeta, QR…). Al escribirlo se abre el capítulo: página del manga, video y mensaje.
4. Aparece la pista siguiente. Al terminar la sexta etapa llega el final con la pregunta.

Las etapas se desbloquean en orden; no se puede saltar ninguna.

## Antes de publicar (checklist)
1. **Cambia todos los códigos y la contraseña.** Abre `tools/generar-codigos.html` con doble clic, escribe un código por línea, copia cada hash en `codeHash` (y el de la contraseña en `accessHash`). Los valores actuales son los del prototipo: `SORPRESA2026`, `INICIO2026`, `ALMUERZO`, `PICNIC`, `BOLSO`, `CENA`, `CASA`.
2. **Coordenadas reales** en `latitude` / `longitude` de cada etapa (decimales, p. ej. `7.9012` y `-72.5123`; para el bolso se reutiliza el picnic con `sameLocationAs: 3`). Sin coordenadas la etapa no aparece en el mapa.
3. **Revisa los textos** (`clue`, `arrival`, `finale`). Están escritos como borrador a partir de la historia del manga.
4. **Videos**: copia los MP4 a `assets/videos/` con esos nombres. Si un archivo no existe, ese capítulo simplemente no muestra video.
5. **Fotos**: copia tus fotos (JPG, máx. ~1600 px de ancho, <500 KB) a `assets/images/fotos/` y descomenta/añade líneas en `photos`. Se muestran en tinta/sepia y recuperan el color al tocarlas (`photoStyle: "color"` para verlas normales).
6. **Canciones**: MP3 en `assets/audio/` con los nombres indicados en `songs`.
7. Prueba **todo el recorrido en un celular real**, con datos móviles, en los lugares reales.

### Comprimir videos (recomendado)
GitHub rechaza archivos de más de 100 MB y recomienda sitios de menos de 1 GB. Con ffmpeg:
```bash
ffmpeg -i original.mov -vf "scale=-2:720" -c:v libx264 -crf 28 -preset slow -c:a aac -b:a 128k -movflags +faststart capitulo-1.mp4
```
Apunta a menos de 25 MB por video.

## Publicar en GitHub Pages
1. Crea un repositorio nuevo en GitHub y sube **el contenido** de esta carpeta (que `index.html` quede en la raíz del repo). Desde la web: *Add file → Upload files*; o con git:
   ```bash
   git init && git add . && git commit -m "Primera versión"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/TU_REPO.git
   git push -u origin main
   ```
2. En el repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Cada `git push` a `main` publica el sitio (pestaña *Actions* para ver el progreso). La dirección será `https://TU_USUARIO.github.io/TU_REPO/`.
4. Opcional: genera un **QR** de esa dirección para imprimirlo en la invitación.

El workflow no publica `tools/`, `README.md` ni `.github/`.

## Probar en tu computador
Usa un servidor local (los navegadores bloquean algunas funciones con `file://`):
```bash
python3 -m http.server 8000      # y abre http://localhost:8000
```
Añade `?admin=1` a la dirección para ver el botón **Reiniciar progreso** (útil para ensayar). Si cambias el `salt` o archivos y el celular muestra cosas viejas, sube `VERSION` en `sw.js`.

## Privacidad y seguridad (léelo)
- Las contraseñas y los códigos están guardados como **hash SHA-256**, no en texto: ya no se leen abriendo el código fuente. Aun así, códigos cortos (`CASA`) pueden adivinarse por fuerza bruta si alguien descarga el sitio. Para una sorpresa privada es suficiente; no es seguridad real.
- **GitHub Pages gratis exige repositorio público**: cualquiera con el enlace del repo puede ver fotos, videos, coordenadas y textos. Si hay algo íntimo, no lo subas, o usa un plan/hosting con repo privado (GitHub Pro, Netlify o Cloudflare Pages permiten repos privados).
- El sitio lleva `noindex` para que Google no lo indexe, pero eso no lo hace secreto.
- Progreso y sesión se guardan en el navegador del dispositivo (36 h de sesión, configurable en `sessionHours`).

## Requiere internet
Las tipografías (Google Fonts), el mapa (Leaflet + OpenStreetMap) y las teselas se cargan desde internet. Si no hay red, el juego sigue funcionando (el mapa muestra un aviso) y las páginas ya vistas quedan en caché gracias al modo offline básico.
