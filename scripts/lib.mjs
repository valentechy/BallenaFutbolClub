import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const MATCHES_DIR = join(ROOT, "partidos");

export const RESULTADOS = ["blancos", "negros", "empate"];
export const PUNTOS = { victoria: 4, empate: 2, derrota: 1 };
export const LIGA_RE = /^(invierno|verano)-\d{4}$/;

const norm = (s) => s.trim().toLowerCase();

export function loadPlayers() {
  const file = "jugadores.json";
  const list = JSON.parse(readFileSync(join(ROOT, file), "utf8"));
  if (!Array.isArray(list)) throw new Error(`${file}: debe ser una lista de nombres`);
  const seen = new Map();
  for (const n of list) {
    if (typeof n !== "string" || !n.trim()) throw new Error(`${file}: hay nombres vacíos o no válidos`);
    if (n !== n.trim()) throw new Error(`${file}: '${n}' tiene espacios al principio o al final`);
    if (seen.has(norm(n))) throw new Error(`${file}: nombre duplicado: '${seen.get(norm(n))}' / '${n}'`);
    seen.set(norm(n), n);
  }
  return new Set(list);
}

export function matchPath(liga, jornada) {
  return join(MATCHES_DIR, liga, `${String(jornada).padStart(2, "0")}.json`);
}

export function ligaLabel(liga) {
  const [tipo, año] = liga.split("-");
  return `${tipo[0].toUpperCase()}${tipo.slice(1)} ${año}`;
}

/** Devuelve [{ liga, partidos: [...] }] con las ligas ordenadas de más antigua a más reciente. */
export function loadLigas() {
  const players = loadPlayers();
  const ligas = [];
  for (const liga of readdirSync(MATCHES_DIR, { withFileTypes: true })) {
    if (!liga.isDirectory()) continue;
    if (!LIGA_RE.test(liga.name)) throw new Error(`partidos/${liga.name}: la liga debe llamarse invierno-AAAA o verano-AAAA`);
    const dir = join(MATCHES_DIR, liga.name);
    const partidos = readdirSync(dir)
      .filter((f) => f !== ".gitkeep")
      .sort()
      .map((f) => {
        const label = `${liga.name}/${f}`;
        if (!/^\d{2}\.json$/.test(f)) throw new Error(`${label}: el archivo debe llamarse NN.json (01.json, 02.json...)`);
        const m = JSON.parse(readFileSync(join(dir, f), "utf8"));
        m.jornada = Number(f.slice(0, 2));
        validate(m, label, players);
        return m;
      });
    ligas.push({ liga: liga.name, partidos });
  }
  const last = (l) => l.partidos.map((p) => p.fecha).sort().at(-1) ?? "";
  return ligas.sort((a, b) => last(a).localeCompare(last(b)) || a.liga.localeCompare(b.liga));
}

function validate(m, label, players) {
  const fail = (msg) => {
    throw new Error(`${label}: ${msg}`);
  };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(m.fecha ?? "")) fail("falta 'fecha' (YYYY-MM-DD)");
  if (!Array.isArray(m.blancos) || !Array.isArray(m.negros)) fail("faltan los equipos 'blancos' y 'negros'");
  const suplentes = Array.isArray(m.suplentes) ? m.suplentes : [];
  const all = [...m.blancos, ...m.negros, ...suplentes];
  if (all.some((n) => typeof n !== "string" || !n.trim())) fail("hay nombres vacíos");
  const dup = all.find((n, i) => all.indexOf(n) !== i);
  if (dup) fail(`jugador repetido: ${dup}`);
  const unknown = all.filter((n) => !players.has(n));
  if (unknown.length) fail(`jugadores que no existen en jugadores.json: ${unknown.join(", ")}`);
  if (m.resultado != null && !RESULTADOS.includes(m.resultado))
    fail(`resultado inválido '${m.resultado}' (usa ${RESULTADOS.join(" | ")})`);
  if (m.marcador != null) {
    const g = /^(\d+)-(\d+)$/.exec(m.marcador);
    if (!g) fail(`marcador inválido '${m.marcador}' (usa 5-3, blancos-negros)`);
    const esperado = +g[1] > +g[2] ? "blancos" : +g[1] < +g[2] ? "negros" : "empate";
    if (m.resultado !== esperado) fail(`el marcador ${m.marcador} implica '${esperado}', pero resultado es '${m.resultado}'`);
  }
}

export function computeStandings(partidos) {
  const table = new Map();
  const row = (name) => {
    if (!table.has(name)) table.set(name, { jugador: name, pj: 0, pg: 0, pe: 0, pp: 0, puntos: 0 });
    return table.get(name);
  };

  for (const m of partidos) {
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
