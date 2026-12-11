# Runbook de despliegue y rollback

## Despliegue normal

1. Merge a `main` con `--no-ff`.
2. GitHub Actions ejecuta:
   - **CI**: typecheck, lint, formato, fronteras, contenido, cobertura, build, presupuesto y E2E en Chromium, Firefox y WebKit.
   - **Deploy a GitHub Pages**: build con `VITE_BASE=/flicky/` y publicación.
3. Verificar:
   - `https://moltogit.github.io/flicky/` responde 200.
   - `manifest.webmanifest`, `sw.js` e `icons/icon-192.png` responden 200.
   - La consola no muestra errores y el LCD se dibuja.

## Despliegue manual

```bash
gh workflow run deploy-pages.yml --repo moltogit/flicky --ref main
gh run watch <run-id> --repo moltogit/flicky
```

## Rollback

**Opción A — redesplegar una versión anterior (rápida):**

```bash
gh run list --repo moltogit/flicky --workflow deploy-pages.yml --limit 10
gh run rerun <run-id-anterior> --repo moltogit/flicky
```

El workflow hace checkout del commit de ese run y reconstruye el artefacto.

**Opción B — revertir el código:**

```bash
git revert <commit> --no-edit
git push origin main
```

## Datos y versiones

- El save viaja en `localStorage` (`flicky:save:v1`); las migraciones v1→v2→v3 se aplican al cargar.
- Un despliegue nuevo no borra partidas. Si cambia el esquema, añadir una migración y un test.
- Para recuperar una partida: Ajustes → Exportar (código con checksum) / Importar.
- Si una partida queda corrupta, la app muestra el error y permite empezar de cero sin romper la UI.

## Incidents frecuentes

| Síntoma                             | Causa probable                   | Acción                                                     |
| ----------------------------------- | -------------------------------- | ---------------------------------------------------------- |
| La app no actualiza tras el deploy  | Service worker con caché antigua | Recargar; el SW usa `autoUpdate` y `cleanupOutdatedCaches` |
| Segunda pestaña bloqueada           | Web Lock activo en la primera    | Cerrar la primera pestaña o esperar; es intencional        |
| "El reloj parece haber retrocedido" | Cambio de hora o manipulación    | El juego no avanza hasta que el reloj se normaliza         |
| No se puede guardar                 | `localStorage` lleno o bloqueado | Exportar la partida y liberar espacio                      |
| E2E falla solo en un navegador      | Diferencia de Web Locks/SW       | Revisar el job `E2E (<browser>)` y el log de Playwright    |

## Comprobación post-deploy

```bash
curl -sI https://moltogit.github.io/flicky/ | head -1
curl -s https://moltogit.github.io/flicky/manifest.webmanifest | head -c 200
```

Y en el navegador: instalar la PWA, activar modo avión, recargar y comprobar que el LCD sigue visible.
