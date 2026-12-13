import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const MATCHES_DIR = join(ROOT, "partidos");

export const RESULTADOS = ["blancos", "negros", "empate"];
export const PUNTOS = { victoria: 4, empate: 2, derrota: 1 };

const norm = (s) => s.trim().toLowerCase();

export function loadPlayers() {
  const file = "jugadores.json";
  const list = JSON.parse(readFileSync(join(ROOT, file), "utf8"));
  if (!Array.isArray(list)) throw new Error(`${file}: debe ser una lista de nombres`);
  const seen = new Map();
  for (const n of list) {
    if (typeof n !== "string" || !n.trim()) throw new Error(`${file}: hay nombres vacíos o no válidos`);
    if (n !== n.trim()) throw new Error(`${file}: '${n}' tiene espacios al principio o al final`);
    if (seen.has(norm(n)))
      throw new Error(`${file}: nombre duplicado: '${seen.get(norm(n))}' / '${n}'`);
    seen.set(norm(n), n);
  }
  return new Set(list);
}

export function loadMatches() {
  const players = loadPlayers();
  return readdirSync(MATCHES_DIR)
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
    .sort()
    .map((f) => {
      const match = JSON.parse(readFileSync(join(MATCHES_DIR, f), "utf8"));
      match.fecha = f.replace(".json", "");
      validate(match, f, players);
      return match;
    });
}

function validate(m, file, players) {
  const fail = (msg) => {
    throw new Error(`${file}: ${msg}`);
  };
  if (!Array.isArray(m.blancos) || !Array.isArray(m.negros)) fail("faltan los equipos 'blancos' y 'negros'");
  const all = [...m.blancos, ...m.negros];
  if (all.some((n) => typeof n !== "string" || !n.trim())) fail("hay nombres vacíos");
  const dup = all.find((n, i) => all.indexOf(n) !== i);
  if (dup) fail(`jugador repetido: ${dup}`);
  const suplentes = Array.isArray(m.suplentes) ? m.suplentes : [];
  const unknown = [...all, ...suplentes].filter((n) => !players.has(n));
  if (unknown.length) fail(`jugadores que no existen en jugadores.json: ${unknown.join(", ")}`);
  if (m.resultado != null && !RESULTADOS.includes(m.resultado))
    fail(`resultado inválido '${m.resultado}' (usa ${RESULTADOS.join(" | ")})`);
}

export function computeStandings(matches) {
  const table = new Map();
  const row = (name) => {
    if (!table.has(name)) table.set(name, { jugador: name, pj: 0, pg: 0, pe: 0, pp: 0, puntos: 0 });
    return table.get(name);
  };

  for (const m of matches) {
    if (!m.resultado) continue; // pendiente de jugar
    for (const [team, players] of [["blancos", m.blancos], ["negros", m.negros]]) {
      for (const name of players) {
        const r = row(name);
        r.pj++;
        if (m.resultado === "empate") {
          r.pe++;
          r.puntos += PUNTOS.empate;
        } else if (m.resultado === team) {
          r.pg++;
          r.puntos += PUNTOS.victoria;
        } else {
          r.pp++;
          r.puntos += PUNTOS.derrota;
        }
      }
    }
  }

  return [...table.values()].sort(
    (a, b) =>
      b.puntos - a.puntos ||
      b.pg - a.pg ||
      a.pj - b.pj || // a igualdad de puntos, mejor media
      a.jugador.localeCompare(b.jugador, "es")
  );
}
