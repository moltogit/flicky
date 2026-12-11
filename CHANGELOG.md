# Changelog

## 1.5.1 — 2026-12-11

- **La luz ahora tiene efecto real**: apagarla duerme a la mascota al instante y encenderla la despierta.
- Pantalla atenuada, luna, ventana oscura, icono del menú atenuado y mensaje «Luz apagada/encendida».
- De noche con la luz encendida la felicidad decae un 50 % más rápido.
- Tests de los casos de uso de exportar/importar partida.
- README y checklist de release actualizados. Revisado el audit: 4 moderadas solo en herramientas de build; el override que las corregía rompía el precache y se descartó.

## 1.5.0 — 2026-12-11

- La mascota pasea por la pantalla, respira, rebota y parpadea; dormida respira despacio y la Z flota.
- Carcasa más grande con bisel: la pantalla queda dentro del óvalo, con marca FLICKY y botones más separados.
- El movimiento se congela con `prefers-reduced-motion`.

## 1.4.0 — 2026-12-11

- **Arte final**: atlas de 16×16 para los 12 personajes, con contorno, sombras, vientre y rasgos propios.
- Expresiones por estado: normal, feliz, triste, dormido, enfermo y muerto, con parpadeo y respiración.
- Siluetas sólidas para los personajes no descubiertos en la enciclopedia.
- Fondo del hogar mejorado (planta con maceta).

## 1.3.0 — 2026-12-11

- **Dial de Paradise**: cuatro escalas visuales (celular, hogar, calle y planeta) con fondos propios y distinto tamaño/posición de la mascota.
- La escala se guarda en `localStorage` y se controla con un dial accesible bajo el dispositivo.

## 1.2.0 — 2026-12-11

- **Connection**: forma pareja con el código de otra mascota adulta.
- La cría registra el linaje de ambos, desbloquea al personaje de la pareja en la enciclopedia y se refleja en el historial.
- Menú 3×3 con un noveno icono para Connection.
- Save v4 con `partner` y `lineage`, y migración v3→v4.

## 1.1.0 — 2026-12-11

- Aviso automático cuando hay una versión nueva, con botón para actualizar.
- Versión visible bajo el dispositivo.
- Notificaciones opt-in para avisar cuando la mascota necesita atención (mientras la app siga abierta).

## 1.0.0 — 2026-12-11

Primera versión publicada de Flicky.

### Añadido

- Ciclo de vida completo: huevo, bebé, niño, adolescente, adulto y muerte, con 12 personajes originales.
- Hambre, felicidad, disciplina, peso, sueño, caca, enfermedad, llamadas de atención y _care mistakes_.
- Evolución por datos: seis adultos alcanzables según cuidado, disciplina y peso.
- Dos minijuegos: adivinar el lado y atrapar la fruta, con cap diario y recompensas.
- Memorial, historial de vidas, enciclopedia y ocho logros.
- Sonido sintetizado con WebAudio, háptica y silencio persistente.
- PWA instalable y offline con service worker, manifest e iconos propios.
- Partida portable: exportar e importar con código y checksum.
- Multi-pestaña con Web Locks: la segunda pestaña es de solo lectura.
- i18n español/inglés con selector en ajustes.
- Accesibilidad: teclado completo, `aria-live`, `aria-label` detallado y `prefers-reduced-motion`.
- Panel de debug con avance temporal (`?debug=1`).

### Técnico

- Arquitectura hexagonal con fronteras verificadas por ESLint y dependency-cruiser.
- Dominio determinista por minuto, reloj y aleatoriedad inyectados.
- Save versionado (v3) con migraciones v1→v2→v3.
- 140 tests unitarios, 7 flujos E2E y matriz Chromium/Firefox/WebKit.
- Balance validado con 1 000 vidas por política.

### Limitaciones conocidas

- El arte es procedural (placeholders coherentes); no hay atlas de sprites final.
- Las notificaciones push quedan para una versión posterior.
- Sin cuentas ni sincronización en la nube: la partida vive en el dispositivo.
