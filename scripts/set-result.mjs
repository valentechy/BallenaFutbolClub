// Uso: node scripts/set-result.mjs <YYYY-MM-DD> <blancos|negros|empate> [marcador]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { MATCHES_DIR, RESULTADOS } from "./lib.mjs";

const [fecha, resultado, marcador] = process.argv.slice(2);

if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha ?? "")) throw new Error("Fecha inválida, usa YYYY-MM-DD");
if (!RESULTADOS.includes(resultado)) throw new Error(`Resultado inválido, usa: ${RESULTADOS.join(" | ")}`);
if (marcador && !/^\d+-\d+$/.test(marcador)) throw new Error("Marcador inválido, usa el formato 5-3 (blancos-negros)");

const file = join(MATCHES_DIR, `${fecha}.json`);
if (!existsSync(file)) throw new Error(`No existe partidos/${fecha}.json. Sube primero los equipos.`);

const match = JSON.parse(readFileSync(file, "utf8"));
match.resultado = resultado;
if (marcador) match.marcador = marcador;
else delete match.marcador;

writeFileSync(file, JSON.stringify(match, null, 2) + "\n");
console.log(`Resultado de ${fecha}: ${resultado}${marcador ? ` (${marcador})` : ""}`);
