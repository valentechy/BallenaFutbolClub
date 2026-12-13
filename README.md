# 🐋 Ballena Fútbol Club

Clasificación individual por liga, publicada en GitHub Pages.

- Hay dos ligas al año: `invierno-AAAA` y `verano-AAAA`. Cada una tiene su propia clasificación.
- **Puntos:** victoria 4 · empate 2 · derrota 1 (para cada jugador del equipo).
- **Desempate:** puntos → partidos ganados → menos partidos jugados → nombre.

## Estructura

```
jugadores.json                  lista oficial de jugadores (sin duplicados)
partidos/<liga>/<NN>.json       una jornada por archivo (01.json, 02.json...)
origen/                         material de origen (capturas de hojas antiguas)
```

## Flujo semanal

1. **Subir los equipos.** Crear `partidos/<liga>/<NN>.json` y hacer push a `main`:

   ```json
   {
     "fecha": "2027-01-12",
     "blancos": ["Ana", "Luis", "..."],
     "negros": ["Pedro", "Marta", "..."],
     "suplentes": ["Juan"],
     "resultado": null
   }
   ```

   Todos los nombres (incluidos suplentes) deben existir en `jugadores.json`. Si falta alguno, o hay duplicados, la validación falla y no se publica nada. `suplentes` es informativo y no puntúa; `invitados` (opcional, texto libre) tampoco.
   Mientras `resultado` sea `null`, la jornada aparece como "Próximo partido" y no suma.

2. **Registrar el resultado.** *Actions → Registrar resultado → Run workflow*: liga, jornada, resultado (`blancos` / `negros` / `empate`) y, opcionalmente, el marcador (`5-3`, blancos-negros; debe ser coherente con el resultado).
   El workflow guarda el resultado, hace commit y publica la clasificación.

Una liga nueva se crea simplemente creando la carpeta `partidos/verano-2027/` con su `01.json`.

## Web

- `/` → liga más reciente, con enlaces a las demás.
- `/<liga>/` → clasificación de esa liga (y `/<liga>/clasificacion.json`).

## En local

```sh
node scripts/set-result.mjs invierno-2026 18 blancos 3-2   # registrar resultado
node scripts/build.mjs                                     # valida y genera site/
```

Sin dependencias; requiere Node ≥ 20.
