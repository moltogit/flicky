# ADR 0001 — Stack: TypeScript + Vite + Canvas 2D

- **Estado:** aceptado
- **Fecha:** 2026-12-10

## Contexto

Flicky es una mascota virtual que debe poder abrirse con un enlace, instalarse en el móvil y funcionar sin red. El gameplay es una simulación de estado por tiempo real con una pantalla de 64×48 píxeles y menús sencillos.

## Decisión

Aplicación web estática construida con TypeScript estricto y Vite. El render de la pantalla LCD usa Canvas 2D con escalado entero. No se usa framework de UI en el MVP. La distribución es una PWA.

## Alternativas consideradas

| Alternativa         | Motivo del descarte                                                                             |
| ------------------- | ----------------------------------------------------------------------------------------------- |
| Godot 4             | Motor sobredimensionado para un sprite y menús; lógica menos testeable en CI y build web pesado |
| React Native / Expo | Requiere instalación para jugar; peor iteración para animación de canvas                        |
| Unity               | Peso y complejidad injustificados                                                               |
| JS sin tipos        | Mantenibilidad y determinismo insuficientes para una simulación con reglas                      |

## Consecuencias

- El núcleo de simulación se puede probar en Node, sin navegador.
- Publicación inmediata en GitHub Pages; salida a tiendas con Capacitor si llega a ser necesaria.
- El bundle inicial debe mantenerse bajo 150 kB gzip.
- El audio se sintetiza con WebAudio para evitar assets pesados.
