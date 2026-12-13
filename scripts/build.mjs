// Genera el sitio estático en ./site a partir de ./partidos
//   site/index.html            -> liga más reciente
//   site/<liga>/index.html     -> cada liga
//   site/<liga>/clasificacion.json
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, PUNTOS, loadLigas, computeStandings, ligaLabel } from "./lib.mjs";

const ligas = loadLigas();
const out = join(ROOT, "site");

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const fmtFecha = (iso) =>
  new Date(iso + "T12:00:00Z").toLocaleDateString("es-ES", {
    weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });

const resLabel = { blancos: "Ganan Blancos", negros: "Ganan Negros", empate: "Empate" };

const teamsBlock = (m) => `<div class="teams">
    <div><h4>⚪ Blancos</h4><p>${m.blancos.map(esc).join(", ")}</p></div>
    <div><h4>⚫ Negros</h4><p>${m.negros.map(esc).join(", ")}</p></div>
  </div>`;

const CSS = `
  :root { --bg:#f6f7f9; --fg:#14181f; --card:#fff; --line:#e3e6eb; --accent:#0a6cff; --muted:#667085; }
  @media (prefers-color-scheme: dark) { :root { --bg:#0e1116; --fg:#e8ebf0; --card:#171b22; --line:#272d37; --accent:#5aa2ff; --muted:#98a2b3; } }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--fg); font:16px/1.5 system-ui,sans-serif; }
  main { max-width:760px; margin:0 auto; padding:24px 16px 48px; }
  h1 { margin:0 0 4px; font-size:1.7rem; } h2 { font-size:1.1rem; margin:32px 0 12px; }
  .sub { color:var(--muted); margin:0 0 16px; }
  nav { display:flex; flex-wrap:wrap; gap:8px; margin:0 0 20px; }
  nav a { padding:4px 12px; border:1px solid var(--line); border-radius:999px; color:var(--fg); text-decoration:none; background:var(--card); font-size:.9rem; }
  nav a[aria-current] { background:var(--accent); border-color:var(--accent); color:#fff; }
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
  @media (max-width:480px) { .teams { grid-template-columns:1fr; } th, td { padding:8px 4px; } }`;

function renderLiga({ liga, partidos }, base) {
  const standings = computeStandings(partidos);
  const jugados = partidos.filter((m) => m.resultado);
  const pendiente = partidos.filter((m) => !m.resultado).at(-1);

  const nav = [...ligas]
    .reverse()
    .map((l) => `<a href="${base}${l.liga}/"${l.liga === liga ? " aria-current" : ""}>${esc(ligaLabel(l.liga))}</a>`)
    .join("");

  const rows = standings
    .map(
      (r, i) => `<tr><td class="pos">${i + 1}</td><td class="name">${esc(r.jugador)}</td>
  <td>${r.pj}</td><td>${r.pg}</td><td>${r.pe}</td><td>${r.pp}</td><td class="pts">${r.puntos}</td></tr>`
    )
    .join("\n");

  const history = [...jugados]
    .reverse()
    .map(
      (m) => `<details><summary><b>Jornada ${m.jornada}</b> · ${esc(fmtFecha(m.fecha))} · ${resLabel[m.resultado]}${m.marcador ? ` (${esc(m.marcador)})` : ""}</summary>
  ${teamsBlock(m)}</details>`
    )
    .join("\n");

  const next = pendiente
    ? `<section class="next"><h2>Próximo partido · Jornada ${pendiente.jornada} · ${esc(fmtFecha(pendiente.fecha))}</h2>
  ${teamsBlock(pendiente)}</section>`
    : "";

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ballena Fútbol Club · ${esc(ligaLabel(liga))}</title>
<style>${CSS}
</style>
</head>
<body>
<main>
  <h1>🐋 Ballena Fútbol Club</h1>
  <p class="sub">Liga de ${esc(ligaLabel(liga))} · ${jugados.length} jornadas jugadas · Victoria ${PUNTOS.victoria} pts, empate ${PUNTOS.empate}, derrota ${PUNTOS.derrota}</p>
  <nav>${nav}</nav>
  <div class="card"><table>
    <thead><tr><th>#</th><th class="name">Jugador</th><th title="Jugados">PJ</th><th title="Ganados">G</th><th title="Empatados">E</th><th title="Perdidos">P</th><th>Pts</th></tr></thead>
    <tbody>
${rows || '<tr><td colspan="7">Todavía no hay partidos jugados.</td></tr>'}
    </tbody>
  </table></div>
  ${next}
  ${history ? `<h2>Jornadas</h2>\n${history}` : ""}
  <footer>Actualizado: ${new Date().toISOString().slice(0, 10)}</footer>
</main>
</body>
</html>
`;
}

function write(path, content) {
  mkdirSync(join(out, path, ".."), { recursive: true });
  writeFileSync(join(out, path), content);
}

if (ligas.length === 0) {
  write("index.html", "<!doctype html><meta charset=utf-8><title>Ballena Fútbol Club</title><p>Todavía no hay ligas.</p>");
} else {
  for (const l of ligas) {
    write(`${l.liga}/index.html`, renderLiga(l, "../"));
    write(`${l.liga}/clasificacion.json`, JSON.stringify(computeStandings(l.partidos), null, 2) + "\n");
  }
  write("index.html", renderLiga(ligas.at(-1), "./"));
}
console.log(`Sitio generado: ${ligas.map((l) => `${l.liga} (${l.partidos.length} jornadas)`).join(", ") || "sin ligas"}.`);
