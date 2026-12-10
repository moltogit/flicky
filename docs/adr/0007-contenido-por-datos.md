# ADR 0007 — Contenido dirigido por datos

- **Estado:** aceptado
- **Fecha:** 2026-12-10

## Contexto

Los nombres de personajes, los tiempos de balance, las comidas, la paleta y los textos deben poder cambiarse sin tocar TypeScript. El proyecto se desarrolla con agentes de IA y varios paquetes en paralelo: separar contenido de lógica reduce conflictos y permite validar el contenido de forma aislada.

## Decisión

- Todo el contenido vive en **packs JSON**: `pack.json` (personajes, comidas, balance, paleta, audio, flags) más catálogos i18n por locale.
- Los packs se validan con **Zod** en `src/schemas/pack.ts`; el esquema es la fuente de tipos del formato.
- Los personajes se referencian por `id` + `nameKey`; **el código no contiene nombres propios**. El nombre visible se resuelve con el `Translator`.
- Precedencia de configuración: `defaults/` → pack seleccionado → ajustes de usuario → overrides de debug. El merge es determinista y se congela al arrancar.
- El save guarda `packId` y `packVersion`; un cambio de pack se detecta al cargar.
- `npm run validate-content` comprueba referencias cruzadas: sprites existentes, claves i18n en todos los locales, evolución alcanzable, comidas usadas.

## Consecuencias

- Renombrar un personaje o rebalancear el juego es editar JSON, no recompilar lógica.
- Un pack inválido se detecta en CI; en producción se cae al pack por defecto con aviso en el log.
- Añadir un personaje no requiere tocar `Pet`, la FSM ni el render: solo el pack y el atlas.
- El arte y los textos quedan desacoplados del calendario de código, lo que permite paralelizar esos paquetes.
