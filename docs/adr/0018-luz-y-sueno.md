# ADR 0018 — La luz controla el sueño y se nota en la interfaz

- **Estado:** aceptado
- **Fecha:** 2026-12-11

## Contexto

El comportamiento anterior dormía a la mascota automáticamente entre las 21:00 y las 09:00. El botón de luz solo cambiaba un flag que reducía la pérdida de felicidad mientras dormía; pulsarlo no producía ningún cambio visible, y de noche la mascota se dormía aunque la luz estuviera encendida. El jugador percibía la luz como un botón muerto.

## Decisión

- **La luz manda.** `sleeping` = `lightsOff`. Apagar la luz duerme a la mascota; encenderla la despierta, a cualquier hora.
- **Efecto inmediato.** `toggleLights` cambia `activity` en el mismo comando (`sleeping`/`idle`) y emite `lights-toggled` + `slept`/`woke`, sin esperar al siguiente tick.
- **La noche sigue importando.** Con la luz encendida de noche, la felicidad decae a ×1,5; dormida, hambre y felicidad decaen a ×0,5.
- **Feedback en la interfaz**:
  - pantalla atenuada al apagar;
  - luna en la esquina superior;
  - ventana del hogar oscura;
  - icono de la bombilla atenuado en el menú;
  - mensaje «Luz apagada» / «Luz encendida»;
  - el hint muestra «Durmiendo · luz apagada».
- **Estados observables para tests**: `data-lights` y `data-activity` en el `<body>`.

## Consecuencias

- El botón de luz tiene un efecto evidente y didáctico: apagar = dormir, encender = despertar.
- Ya no hay auto-sueño por hora; el jugador controla el descanso. La noche penaliza dejar la luz encendida.
- Las mascotas que ya estaban dormidas con la luz encendida (saves antiguos) se despiertan en el siguiente tick.
- Los tests de tick y de caso de uso cubren dormir, despertar, siesta diurna y penalización nocturna.
