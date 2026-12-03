// Calendário mensal: grade de dias com as aulas registradas.
let AULAS = [];
const NT = { n: 'Aula sem nota', p1: 'Prova 1', p2: 'Prova 2', b: 'Bônus' };
const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const DIAS = ['D','S','T','Q','Q','S','S'];
const el = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pad = (n) => String(n).padStart(2, '0');
const iso = (y, m, d) => y + '-' + pad(m + 1) + '-' + pad(d);
const hj = () => { const d = new Date(); return iso(d.getFullYear(), d.getMonth(), d.getDate()); };

let vAno, vMes; // mês visível
let porDia = new Map();

function carregar() {
  porDia = new Map();
  for (const a of AULAS) {
    if (!porDia.has(a.data)) porDia.set(a.data, []);
    porDia.get(a.data).push(a);
  }
}

function render() {
  const primeiro = new Date(vAno, vMes, 1);
  const nDias = new Date(vAno, vMes + 1, 0).getDate();
  const desloc = primeiro.getDay();
  el('calTitulo').textContent = MESES[vMes] + ' de ' + vAno;

  let h = '';
  for (const d of DIAS) h += '<span class="calwd">' + d + '</span>';
  for (let i = 0; i < desloc; i++) h += '<span class="calcell vazio"></span>';
  for (let dia = 1; dia <= nDias; dia++) {
    const ds = iso(vAno, vMes, dia);
    const aulas = porDia.get(ds) || [];
    const turmas = [...new Set(aulas.map((a) => a.turma))];
    const ehHoje = ds === hj();
    const cls = 'calcell' + (aulas.length ? ' com' : '') + (ehHoje ? ' hoje' : '');
    h += '<button class="' + cls + '" data-d="' + ds + '" aria-label="' + dia + ' de ' + MESES[vMes] + (aulas.length ? ', ' + aulas.length + ' aula(s)' : '') + '">' +
      '<b class="calnum">' + dia + '</b>' + (aulas.length ? '<span class="calcount">' + aulas.length + '</span>' : '') +
      '</button>';
  }
  const total = Math.ceil((desloc + nDias) / 7) * 7;
  for (let i = desloc + nDias; i < total; i++) h += '<span class="calcell vazio"></span>';
  el('calendario').innerHTML = h;
}

function abrirDia(ds) {
  const aulas = (porDia.get(ds) || []).slice().sort((a, b) => a.turma - b.turma);
  const d = new Date(ds + 'T12:00:00');
  el('calDetTit').textContent = d.getDate() + ' de ' + MESES[d.getMonth()] + ' de ' + d.getFullYear() + ' — ' + aulas.length + ' aula(s)';
  let h = '';
  for (const a of aulas) {
    h += '<button class="calcard" data-turma="' + a.turma + '" style="--c:' + corDoDia(a) + '">' +
      '<div class="calcard-top"><h3>' + esc(a.turma_nome) + '</h3><span class="calcard-tipo t-' + a.tipo + '">' + (NT[a.tipo] || a.tipo) + '</span></div>' +
      '<div class="calcard-row"><span>Ciclo</span><b>' + esc(a.ciclo_nome) + '</b></div>' +
      '<div class="calcard-row"><span>Presença</span><b>' + (a.marcados ? Math.round(a.presentes / a.marcados * 100) + '%' : '–') + ' <small>' + a.presentes + '/' + a.marcados + '</small></b></div>' +
      '</button>';
  }
  el('calDetBody').innerHTML = h || '<p class="gnone">Nenhuma aula registrada neste dia.</p>';
  el('calDet').hidden = false;
  el('calDet').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function corDoDia(a) {
  const t = (TURMAS.find((x) => x.id === a.turma) || {}).dia_semana;
  const cores = {
    Segunda: 'var(--d-seg)', 'Terça': 'var(--d-ter)', Quarta: 'var(--d-qua)',
    Quinta: 'var(--d-qui)', Sexta: 'var(--d-sex)', 'Sábado': 'var(--d-sab)', Domingo: 'var(--d-dom)'
  };
  return cores[t] || 'var(--d-seg)';
}

el('calPrev').addEventListener('click', () => { vMes--; if (vMes < 0) { vMes = 11; vAno--; } render(); });
el('calNext').addEventListener('click', () => { vMes++; if (vMes > 11) { vMes = 0; vAno++; } render(); });
el('calDetClose').addEventListener('click', () => { el('calDet').hidden = true; });
el('calendario').addEventListener('click', (e) => {
  const b = e.target.closest('.calcell');
  if (b && !b.classList.contains('vazio')) abrirDia(b.dataset.d);
});
el('calDetBody').addEventListener('click', (e) => {
  const b = e.target.closest('.calcard');
  if (b) location.href = 'notas.html#turma-' + b.dataset.turma;
});

(async function iniciar() {
  const u = await Layout.montar('calendario');
  if (!u) return;
  const hoje = new Date();
  vAno = hoje.getFullYear(); vMes = hoje.getMonth();
  try {
    const r = await API.request('/calendario');
    AULAS = r.aulas || [];
    TURMAS = r.turmas || [];
    carregar();
    render();
  } catch (e) {
    el('msg').textContent = e.message;
  }
})();