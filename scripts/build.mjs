// Genera el sitio estático en ./site a partir de ./partidos
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, PUNTOS, loadMatches, computeStandings } from "./lib.mjs";

const matches = loadMatches();
const standings = computeStandings(matches);
const jugados = matches.filter((m) => m.resultado);
const pendientes = matches.filter((m) => !m.resultado);

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const fmtFecha = (iso) =>
  new Date(iso + "T12:00:00Z").toLocaleDateString("es-ES", {
    weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });

const rows = standings
  .map(
    (r, i) => `<tr>
  <td class="pos">${i + 1}</td><td class="name">${esc(r.jugador)}</td>
  <td>${r.pj}</td><td>${r.pg}</td><td>${r.pe}</td><td>${r.pp}</td>
  <td class="pts">${r.puntos}</td></tr>`
  )
  .join("\n");

const resLabel = { blancos: "Ganan Blancos", negros: "Ganan Negros", empate: "Empate" };

const history = [...jugados]
  .reverse()
  .map(
    (m) => `<details><summary><b>${esc(fmtFecha(m.fecha))}</b> · ${resLabel[m.resultado]}${m.marcador ? ` (${esc(m.marcador)})` : ""}</summary>
  <div class="teams">
    <div><h4>⚪ Blancos</h4><p>${m.blancos.map(esc).join(", ")}</p></div>
    <div><h4>⚫ Negros</h4><p>${m.negros.map(esc).join(", ")}</p></div>
  </div></details>`
  )
  .join("\n");

const next = pendientes.at(-1);
const nextBlock = next
  ? `<section class="next"><h2>Próximo partido · ${esc(fmtFecha(next.fecha))}</h2>
  <div class="teams">
    <div><h4>⚪ Blancos</h4><p>${next.blancos.map(esc).join(", ")}</p></div>
    <div><h4>⚫ Negros</h4><p>${next.negros.map(esc).join(", ")}</p></div>
  </div></section>`
  : "";

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ballena Fútbol Club · Clasificación</title>
<style>
  :root { --bg:#f6f7f9; --fg:#14181f; --card:#fff; --line:#e3e6eb; --accent:#0a6cff; --muted:#667085; }
  @media (prefers-color-scheme: dark) { :root { --bg:#0e1116; --fg:#e8ebf0; --card:#171b22; --line:#272d37; --accent:#5aa2ff; --muted:#98a2b3; } }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--fg); font:16px/1.5 system-ui,sans-serif; }
  main { max-width:760px; margin:0 auto; padding:24px 16px 48px; }
  h1 { margin:0 0 4px; font-size:1.7rem; } h2 { font-size:1.1rem; margin:32px 0 12px; }
  .sub { color:var(--muted); margin:0 0 20px; }
  .card { background:var(--card); border:1px solid var(--line); border-radius:12px; overflow:hidden; }
  table { width:100%; border-collapse:collapse; }
  th, td { padding:10px 8px; text-align:center; border-bottom:1px solid var(--line); }
  th { font-size:.75rem; text-transform:uppercase; letter-spacing:.04em; color:var(--muted); background:var(--bg); }
  tr:last-child td { border-bottom:0; }
  td.name, th.name { text-align:left; } td.pos { color:var(--muted); width:36px; }
  td.pts { font-weight:700; color:var(--accent); }
  tbody tr:nth-child(1) td.name { font-weight:700; }
  details { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:10px 14px; margin-bottom:8px; }
  summary { cursor:pointer; }
  .teams { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:8px; }
  .teams h4 { margin:0 0 4px; } .teams p { margin:0; color:var(--muted); }
  .next { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:4px 16px 16px; }
  footer { margin-top:32px; color:var(--muted); font-size:.85rem; }
  @media (max-width:480px) { .teams { grid-template-columns:1fr; } th, td { padding:8px 4px; } }
</style>
</head>
<body>
<main>
  <h1>🐋 Ballena Fútbol Club</h1>
  <p class="sub">Clasificación individual · ${jugados.length} partidos jugados · Victoria ${PUNTOS.victoria} pts, empate ${PUNTOS.empate}, derrota ${PUNTOS.derrota}</p>
  <div class="card"><table>
    <thead><tr><th>#</th><th class="name">Jugador</th><th title="Jugados">PJ</th><th title="Ganados">G</th><th title="Empatados">E</th><th title="Perdidos">P</th><th>Pts</th></tr></thead>
    <tbody>
${rows || '<tr><td colspan="7">Todavía no hay partidos jugados.</td></tr>'}
    </tbody>
  </table></div>
  ${nextBlock}
  ${history ? `<h2>Partidos</h2>\n${history}` : ""}
  <footer>Actualizado: ${new Date().toISOString().slice(0, 10)}</footer>
</main>
</body>
</html>
`;

const out = join(ROOT, "site");
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "index.html"), html);
writeFileSync(join(out, "clasificacion.json"), JSON.stringify(standings, null, 2) + "\n");
console.log(`Sitio generado: ${standings.length} jugadores, ${jugados.length} partidos jugados.`);
