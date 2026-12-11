# Balance

Resultados de la simulación a gran escala con el pack `default` (10 días por vida, seed 42).

```bash
npm run balance -- --lives=1000 --days=10
```

| Política                                             | Adultos vivos | Muertes                          | Personajes                          | Fallos medios |
| ---------------------------------------------------- | ------------- | -------------------------------- | ----------------------------------- | ------------- |
| `good` (cuidado cada 10 min, regaña llamadas falsas) | 1000/1000     | 0                                | Nilo 1000                           | 0,03          |
| `average` (cada 15 min, sin regañar)                 | 1000/1000     | 0                                | Rufo 1000                           | 0,17          |
| `bad` (cada 120 min, sin curar ni limpiar)           | 0/1000        | 1000 por enfermedad a los 0,73 d | Bolo 794, Momi 202, Pepa 2, Chopo 2 | 61,86         |

## Lectura

- El cuidado perfecto llega a adulto sin muertes y con 0,03 fallos medios.
- Un jugador constante pero que nunca usa la disciplina termina en Rufo: la disciplina es una mecánica que hay que practicar.
- El abandono muere por enfermedad en menos de un día, como debe ser.
- La vejez no aparece en la ventana de 10 días con cuidado perfecto porque la longevidad adulta es de hasta 10 días y empieza tras ~3 días de etapas; la simulación de 10 días termina antes.

## Alcanzabilidad de adultos

| Adulto    | Criterios                           | Cómo se alcanza                    |
| --------- | ----------------------------------- | ---------------------------------- |
| **Nilo**  | ≤1 fallo, disciplina ≥90, peso ≤18  | 4 regaños (100) y cuidado perfecto |
| **Lumi**  | ≤1 fallo, disciplina ≥75, peso ≤22  | 3 regaños (75) y cuidado perfecto  |
| **Tavo**  | ≤3 fallos, disciplina ≥50, peso ≤28 | 2 regaños (50) y cuidado bueno     |
| **Rufo**  | ≤5 fallos, peso ≤35                 | Cuidado constante sin disciplina   |
| **Grin**  | ≤8 fallos                           | Cuidado irregular                  |
| **Chopo** | Sin criterios (fallback)            | Descuidado o sin disciplina        |

Los seis están cubiertos por tests de selección en `tests/unit/evolution.test.ts`.

## Cómo ajustar

Todo vive en `content/packs/default/pack.json`:

- `balance`: tiempos, decaimientos, enfermedad, muerte y ausencia.
- `characters[].evolution.criteria`: prioridad y umbrales de cada adulto.
- `minigames`: rondas, recompensas y cap diario.

Después de cambiar el pack: `npm run validate-content && npm run balance`.
