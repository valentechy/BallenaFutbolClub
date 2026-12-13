# 🐋 Ballena Fútbol Club

Clasificación individual semanal, publicada en GitHub Pages.

**Puntos:** victoria 4 · empate 2 · derrota 1 (para cada jugador del equipo).
**Desempate:** puntos → partidos ganados → menos partidos jugados → nombre.

## Flujo semanal

1. **Subir los equipos.** Crear `partidos/YYYY-MM-DD.json` (fecha del partido) y hacer push a `main`:

   ```json
   {
     "blancos": ["Ana", "Luis", "..."],
     "negros": ["Pedro", "Marta", "..."],
     "suplentes": ["Juan"],
     "resultado": null
   }
   ```

   Todos los nombres (incluidos suplentes) deben existir en `jugadores.json`, que es la lista oficial de jugadores (una lista de nombres, sin duplicados, ni siquiera por mayúsculas). Si un nombre no está o hay duplicados, la validación falla y no se publica nada. `suplentes` es informativo y no puntúa.
   Mientras `resultado` sea `null`, el partido aparece como "Próximo partido" y no suma.

2. **Registrar el resultado.** En GitHub: *Actions → Registrar resultado → Run workflow*, e indicar la fecha, el resultado (`blancos` / `negros` / `empate`) y, opcionalmente, el marcador (`5-3`, blancos-negros).
   El workflow guarda el resultado en el JSON, hace commit y publica la clasificación.

También se publica automáticamente en cada push a `main` que toque `partidos/` o `scripts/`.

## Puesta en marcha (una sola vez)

1. Sustituir los jugadores ficticios de `jugadores.json` por los reales.
2. Pages debe estar con *Source: GitHub Actions* (ya configurado vía API).

## En local

```sh
node scripts/set-result.mjs 2026-12-07 blancos 5-3   # registrar resultado
node scripts/build.mjs                               # genera site/index.html y site/clasificacion.json
```

Sin dependencias; requiere Node ≥ 20.
