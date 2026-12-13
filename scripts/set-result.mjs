// Uso: node scripts/set-result.mjs <liga> <jornada> <blancos|negros|empate> [marcador]
// Ejemplo: node scripts/set-result.mjs verano-2027 3 blancos 5-3
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { LIGA_RE, RESULTADOS, matchPath } from "./lib.mjs";

const [liga, jornada, resultado, marcador] = process.argv.slice(2);

if (!LIGA_RE.test(liga ?? "")) throw new Error("Liga inválida, usa invierno-AAAA o verano-AAAA");
if (!/^\d{1,2}$/.test(jornada ?? "")) throw new Error("Jornada inválida, usa un número (1, 2, ...)");
if (!RESULTADOS.includes(resultado)) throw new Error(`Resultado inválido, usa: ${RESULTADOS.join(" | ")}`);
if (marcador && !/^\d+-\d+$/.test(marcador)) throw new Error("Marcador inválido, usa el formato 5-3 (blancos-negros)");

const file = matchPath(liga, jornada);
if (!existsSync(file)) throw new Error(`No existe ${file}. Sube primero los equipos.`);

const match = JSON.parse(readFileSync(file, "utf8"));
match.resultado = resultado;
if (marcador) match.marcador = marcador;
else delete match.marcador;

writeFileSync(file, JSON.stringify(match, null, 2) + "\n");
console.log(`${liga} jornada ${jornada}: ${resultado}${marcador ? ` (${marcador})` : ""}`);
