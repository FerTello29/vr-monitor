# vr-monitor (GitHub Pages)

Dashboard remoto de solo lectura: HTML5 + Bootstrap 5 (copia local en `vendor/`, licencia MIT) + JS ES modules.

- **WSS directo** a EC2 (`wss://DOMINIO/ws/monitor`): snapshot inicial y cambios confirmados sin recargar.
- **REST por Vercel** (`https://vr-proxy-kappa.vercel.app/api`): health, ready y recuperación del estado al reconectar.
- Reconexión exponencial con jitter, heartbeat, control de `version` (descarta mensajes antiguos), cronómetro que
  solo interpola mientras el intento está `EN_CURSO`, datos con `textContent`, CSP estricta, tabla apilada en móvil.

## Configuración

Edite `js/config.js`: `API_BASE` y `WS_URL`. Si su dominio no termina en `.duckdns.org` o su proxy no está en
`.vercel.app`, ajuste también `connect-src` en la CSP de `index.html`.

Para pruebas locales (Live Server en `http://127.0.0.1:5500`) se pueden sobrescribir por URL:
`index.html?api=http://127.0.0.1:8000/api&ws=ws://127.0.0.1:8000/ws/monitor`.

## Publicar

```bash
git init && git add . && git commit -m "Practica 3.3" && git branch -M main
```

```bash
git remote add origin https://github.com/USUARIO/vr-monitor.git && git push -u origin main
```

Settings → Pages → Deploy from a branch → `main` → `/(root)` → Save → Enforce HTTPS.
