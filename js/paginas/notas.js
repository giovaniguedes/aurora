/* INPRO — Presença e notas (frontend)
   Toda leitura/escrita de dados passa por API (js/api.js). As regras de negócio ficam no backend. */
var T = [], S = { g: {}, p: {}, m: {}, d: {}, al: [], nx: 1000, sc: 100, tv: 2 };
var sel = 0, A = [], date = '', ci = 0;
var NC_PADRAO = ['Word', 'Excel', 'PowerPoint', 'Ferramentas Online', 'Canva', 'Photoshop'];
var NC = NC_PADRAO.map(function (n, i) { return { id: i, nome: n }; });
var NT = { n: 'Aula sem nota', p1: 'Prova 1', p2: 'Prova 2', b: 'Bônus' };
var MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
var rows = document.getElementById('rows'), dt = document.getElementById('dt');
var mn = document.querySelector('main'), ge = document.getElementById('geral');

function pad(n) { return ('0' + n).slice(-2); }
function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function hojeS() { return iso(new Date()); }
var DIAS_SEMANA = { Domingo: 0, Segunda: 1, 'Terça': 2, Quarta: 3, Quinta: 4, Sexta: 5, 'Sábado': 6 };
// Próxima data da turma (dia da semana dela) que ainda não tem aula registrada.
function proximaAula(turmaId) {
  var t = turma(turmaId);
  var alvo = t ? DIAS_SEMANA[t.dia_semana] : null;
  if (alvo == null) return hojeS();
  var d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + ((alvo - d.getDay() + 7) % 7));
  for (var i = 0; i < 104; i++) {
    var s = iso(d);
    var m = S.m[turmaId + '|' + s];
    if (!m || !m.reg) return s;
    d.setDate(d.getDate() + 7);
  }
  return iso(d);
}
function r1(x) { return Math.round(x * 10) / 10; }
function fmt(x) { return x == null ? '' : String(Math.round(x * 10) / 10).replace('.', ','); }
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
function dm(d) { return String(d).slice(8) + '/' + String(d).slice(5, 7); }
function dm2(d) { return String(d).split('-').reverse().join('/'); }
function vv(x) { return x == null ? '–' : fmt(x); }
function norm(x) { return String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function turma(id) { return T.find(function (t) { return t.id === Number(id); }) || null; }
function nomeTurma(id) { var t = turma(id); return t ? t.nome : String(id); }
function ciclosDe(id) {
  var t = turma(id);
  if (t && t.ciclos_detalhe && t.ciclos_detalhe.length) return t.ciclos_detalhe;
  return NC_PADRAO.map(function (n, i) { return { id: i, nome: n }; });
}
function cicloId0() { return NC.length ? NC[0].id : 0; }
function cicloNome(t, id) {
  var L = ciclosDe(t);
  for (var i = 0; i < L.length; i++) if (String(L[i].id) === String(id)) return L[i].nome;
  return '–';
}
function total(g) { return (g == null || g.p1 == null || g.p2 == null) ? null : Math.min(100, g.p1 + g.p2 + (g.b || 0)); }
function sitC(t) { return t == null ? 'x' : t >= 90 ? 'a' : t >= 70 ? 'w' : 'r'; }
function sitT(t) { return t == null ? 'Não lançado' : t >= 90 ? 'Aprovado' : t >= 70 ? 'Recuperação' : 'Reprovado'; }
function msg(t) { document.getElementById('msg').textContent = t || ''; }

function defC() {
  var best = null, bc = cicloId0();
  for (var k in S.m) {
    var q = k.split('|'), mm = S.m[k];
    if (mm.reg && +q[0] === sel && q[1] < date && (best === null || q[1] > best)) { best = q[1]; bc = mm.c | 0; }
  }
  return bc;
}
function Mr() { return S.m[sel + '|' + date] || { t: 'n', reg: false, c: defC() }; }
function G(a) {
  return S.g[sel + '|' + ci + '|' + a.id] || { p1: null, p2: null, b: null };
}
function Gc(a, c) { return S.g[sel + '|' + c + '|' + a.id] || { p1: null, p2: null, b: null }; }
function des(a, d) { var x = S.d[a.id]; return !!(x && d >= x.s && (!x.r || d < x.r)); }
function ativo(a, d) {
  var ok = false;
  for (var i = 0; i < a.v.length; i++) {
    var v = a.v[i];
    if (v.t === sel && d >= v.de && (!v.ate || d < v.ate)) ok = true;
  }
  return ok && !des(a, d);
}
function AA(d) { d = d || date; return A.filter(function (a) { return ativo(a, d); }); }
function vin(a) { var l = a.v.filter(function (v) { return v.t === sel; }); return l[l.length - 1]; }
function alunos(k) { return S.al.filter(function (a) { return a.v.some(function (v) { return v.t === k; }); }).sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); }); }
function falt(a) {
  var n = a.f0 || 0, suf = '|' + a.id;
  for (var k in S.p) if (S.p[k] === 'F' && k.slice(-suf.length) === suf && ativo(a, k.split('|')[1])) n++;
  return n;
}
function semLanc(a) {
  var suf = '|' + a.id;
  for (var k in S.p) if (k.slice(-suf.length) === suf) return false;
  for (var i = 0; i < NC.length; i++) {
    var g = S.g[sel + '|' + NC[i].id + '|' + a.id]; if (!g) continue;
    if (g.p1 != null || g.p2 != null || g.b != null) return false;
  }
  return a.v.length < 2;
}

function head() {
  var m = Mr();
  dt.value = date.split('-').reverse().join('/');
  document.getElementById('titulo').textContent = turma(sel) ? turma(sel).nome : '';
  document.getElementById('info').textContent = (turma(sel) ? turma(sel).curso : '') + '. Total = Prova 1 + Prova 2 + Bônus (máximo 100). Aprovado a partir de 90, recuperação de 70 a 89 e reprovado abaixo de 70.';
  var tp = document.getElementById('tipo'); tp.value = m.t; tp.disabled = m.reg;
  var cs = document.getElementById('cic');
  cs.innerHTML = NC.map(function (c) { return '<option value="' + c.id + '">' + esc(c.nome) + '</option>'; }).join('');
  cs.value = String(m.c); if (cs.selectedIndex < 0) cs.selectedIndex = 0; cs.disabled = m.reg;
  document.getElementById('st').textContent = m.reg ? 'Registrada' : 'Em lançamento';
  var Lc = [];
  for (var k in S.m) { var q = k.split('|'), mc = S.m[k]; if (+q[0] === sel && (mc.c | 0) === ci && mc.reg) Lc.push(q[1]); }
  if (Lc.indexOf(date) < 0) Lc.push(date);
  Lc.sort();
  document.getElementById('sNum').textContent = Lc.indexOf(date) + 1;
  document.getElementById('reg').textContent = m.reg ? 'Editar aula' : 'Registrar aula';
  document.getElementById('reg').disabled = false;
  document.getElementById('todos').disabled = m.reg;
  msg('');
}
function paint(tr, a) {
  var g = G(a), t = total(g), p = S.p[sel + '|' + date + '|' + a.id], m = Mr();
  var bs = tr.querySelectorAll('.seg button');
  bs[0].setAttribute('aria-pressed', p === 'P'); bs[1].setAttribute('aria-pressed', p === 'F');
  var at = ativo(a, date);
  tr.classList.toggle('off', !at);
  bs[0].disabled = bs[1].disabled = m.reg || !at;
  [].forEach.call(tr.querySelectorAll('input'), function (i) { i.disabled = m.reg || !at || m.t !== i.dataset.k; });
  tr.querySelector('.fal').textContent = falt(a);
  tr.querySelector('.tot').textContent = t == null ? '–' : fmt(t);
  var s = tr.querySelector('.sit');
  s.className = 'sit ' + sitC(t); s.textContent = sitT(t);
}
function stats() {
  var V = AA(), P = 0, mk = 0;
  V.forEach(function (a) {
    var p = S.p[sel + '|' + date + '|' + a.id];
    if (p === 'P') P++; if (p) mk++;
  });
  document.getElementById('sPres').textContent = P + ' de ' + V.length;
  document.getElementById('sAus').textContent = mk ? (V.length - P) : '–';
  document.getElementById('sMed').textContent = mk && V.length ? Math.round(P / V.length * 100) + '%' : '–';
  var allp = V.length && V.every(function (a) { return S.p[sel + '|' + date + '|' + a.id] === 'P'; });
  document.getElementById('todos').textContent = allp ? 'Desmarcar todos' : 'Marcar todos presentes';
  document.getElementById('todos').disabled = document.getElementById('todos').disabled || false;
  drawCal();
}
function inp(k, v, max) {
  return '<input type="number" inputmode="decimal" min="0" max="' + max + '" step="0.1" placeholder="–" data-k="' + k + '" value="' + (v == null ? '' : v) + '" aria-label="' + k + '">';
}
function render() {
  if (!T.length) return;
  NC = ciclosDe(sel);
  ci = Mr().c | 0;
  if (!NC.some(function (c) { return String(c.id) === String(ci); })) ci = cicloId0();
  if (!NC.some(function (c) { return String(c.id) === String(gc); })) gc = ci;
  A = alunos(sel);
  Layout.pintarSub();
  head();
  var h = '';
  A.forEach(function (a, i) {
    if (!showD && !ativo(a, date)) return;
    var g = G(a);
    h += '<tr data-i="' + i + '"><td class="nome">' + esc(a.nome) + '</td>' +
      '<td><div class="seg"><button class="p" data-v="P">Presente</button><button class="f" data-v="F">Falta</button></div></td>' +
      '<td class="n fal"></td><td class="n">' + inp('p1', g.p1, 100) + '</td><td class="n">' + inp('p2', g.p2, 100) + '</td><td class="n">' + inp('b', g.b, 20) + '</td>' +
      '<td class="n tot"></td><td class="sit"></td></tr>';
  });
  rows.innerHTML = h;
  [].forEach.call(rows.rows, function (tr) { paint(tr, A[tr.dataset.i]); });
  stats(); drawGeral(); drawAlunos();
}
async function atualizar() {
  try { S = await API.estado(); render(); return true; }
  catch (e) { msg(e.message); return false; }
}
async function trocarData(d) {
  date = d;
  try {
    var r = await API.dia(sel, date);
    S = r.estado;
  } catch (e) { msg(e.message); }
  render();
}

rows.addEventListener('click', async function (e) {
  var b = e.target.closest('.seg button');
  if (!b || Mr().reg) return;
  var tr = b.closest('tr'), a = A[tr.dataset.i];
  try { S = await API.mutar('/aulas/presenca', { turma: sel, data: date, alunoId: a.id, valor: b.dataset.v }); render(); }
  catch (er) { msg(er.message); }
});
rows.addEventListener('input', function (e) {
  var i = e.target;
  if (!i.dataset.k || Mr().reg) return;
  var tr = i.closest('tr'), a = A[tr.dataset.i], g = G(a);
  var v = i.value === '' ? null : parseFloat(i.value);
  if (v != null && isNaN(v)) v = null;
  if (v != null) v = Math.max(0, Math.min(+i.max, v));
  g[i.dataset.k] = v;
  paint(tr, a); stats();
});
rows.addEventListener('change', async function (e) {
  var i = e.target;
  if (!i.dataset.k || Mr().reg) return;
  var tr = i.closest('tr'), a = A[tr.dataset.i];
  var v = i.value === '' ? null : Number(i.value);
  try { S = await API.mutar('/aulas/nota', { turma: sel, data: date, alunoId: a.id, campo: i.dataset.k, valor: v }); render(); }
  catch (er) { msg(er.message); await atualizar(); }
});
document.getElementById('todos').addEventListener('click', async function () {
  if (Mr().reg) return;
  try { S = await API.mutar('/aulas/todos', { turma: sel, data: date }); render(); }
  catch (e) { msg(e.message); }
});
document.getElementById('cic').addEventListener('change', async function () {
  if (Mr().reg) return;
  try { S = await API.mutar('/aulas/ciclo', { turma: sel, data: date, ciclo: +this.value }); render(); }
  catch (e) { msg(e.message); }
});
document.getElementById('tipo').addEventListener('change', async function () {
  if (Mr().reg) return;
  try { S = await API.mutar('/aulas/tipo', { turma: sel, data: date, tipo: this.value }); render(); }
  catch (e) { msg(e.message); }
});
document.getElementById('reg').addEventListener('click', async function () {
  try {
    S = await API.mutar(Mr().reg ? '/aulas/editar' : '/aulas/registrar', { turma: sel, data: date });
    render();
  } catch (e) { msg(e.message); }
});

var vw = 'l', gc = 0, calOpen = false, vm = null, lastDate = null;
function syncTabs() { [].forEach.call(document.getElementById('tabs').children, function (x) { x.setAttribute('aria-selected', x.dataset.v === vw); }); }
function drawGeral() {
  if (vw !== 'g') return;
  var L = [], opts = NC.map(function (c) { return '<option value="' + c.id + '"' + (String(c.id) === String(gc) ? ' selected' : '') + '>' + esc(c.nome) + '</option>'; }).join('');
  for (var k in S.m) { var q = k.split('|'), m = S.m[k]; if (+q[0] === sel && (m.c | 0) === gc && m.reg) L.push(q[1]); }
  L.sort();
  var D = L.length, h = '<div class="gtop"><label>Ciclo <select id="gcic">' + opts + '</select></label></div>';
  if (!D) { ge.innerHTML = h + '<p class="gnone">Nenhuma aula registrada em ' + esc(cicloNome(sel, gc)) + ' para esta turma.</p>'; return; }
  var R2 = A.map(function (a) {
    var P = 0, F = 0, Da = 0, c = '', g = Gc(a, gc);
    L.forEach(function (d) {
      var at = ativo(a, d), p = at ? S.p[sel + '|' + d + '|' + a.id] : undefined;
      if (at) Da++; if (p === 'P') P++; if (p === 'F') F++;
      c += '<td class="n"><span class="mk ' + (p || '') + '">' + (p || '–') + '</span></td>';
    });
    return { a: a, P: P, F: F, Da: Da, c: c, g: g, t: total(g), fr: Da ? Math.round(P / Da * 100) : null };
  });
  var sp = 0, sd = 0, ts = 0, tn = 0, hj = hojeS();
  R2.forEach(function (r) { sp += r.P; sd += r.Da; if (r.t != null) { ts += r.t; tn++; } });
  var AT = R2.filter(function (r) { return ativo(r.a, hj); }),
    dz = R2.filter(function (r) { return des(r.a, hj) && S.d[r.a.id].m !== 'c'; }),
    cz = R2.filter(function (r) { return des(r.a, hj) && S.d[r.a.id].m === 'c'; }),
    f2 = AT.filter(function (r) { return r.F >= 2; }),
    ap = AT.filter(function (r) { return r.t != null && r.t >= 90; }),
    rc = AT.filter(function (r) { return r.t != null && r.t >= 70 && r.t < 90; }),
    rp = AT.filter(function (r) { return r.t != null && r.t < 70; }),
    np = AT.filter(function (r) { return r.g.p1 == null || r.g.p2 == null; });
  h += '<div class="stats gsum"><span>Aulas registradas<b>' + D + '</b></span><span>Frequência do ciclo<b>' + (sd ? Math.round(sp / sd * 100) : 0) + '%</b></span><span>Média das notas<b>' + (tn ? fmt(ts / tn) : '–') + '</b></span><span>Aprovados<b>' + ap.length + '</b></span><span>Em recuperação<b>' + rc.length + '</b></span><span>Reprovados<b>' + rp.length + '</b></span><span>Sem nota<b>' + np.length + '</b></span><span>2+ faltas no ciclo<b>' + f2.length + '</b></span></div>';
  h += '<div class="gl">' + L.map(function (d) {
    var n = R2.filter(function (r) { return ativo(r.a, d) && S.p[sel + '|' + d + '|' + r.a.id] === 'P'; }).length;
    var nd = AA(d).length;
    return '<button class="gd" data-d="' + d + '"><b>' + dm(d) + '</b><small>' + (nd ? Math.round(n / nd * 100) : 0) + '%</small></button>';
  }).join('') + '</div>';
  h += '<div class="tw2"><table><thead><tr><th>Aluno</th>' + L.map(function (d) {
    return '<th class="n" title="' + (NT[S.m[sel + '|' + d]?.t] || '') + '">' + dm(d) + '</th>';
  }).join('') + '<th class="n">Faltas</th><th class="n">Freq.</th><th class="n">Prova 1</th><th class="n">Prova 2</th><th class="n">Bônus</th><th class="n">Total</th><th>Situação</th></tr></thead><tbody>';
  R2.forEach(function (r) {
    var t = r.t;
    h += '<tr><td class="nome">' + esc(r.a.nome) + '</td>' + r.c + '<td class="n">' + r.F + '</td><td class="n">' + (r.fr == null ? '–' : r.fr + '%') + '</td><td class="n">' + vv(r.g.p1) + '</td><td class="n">' + vv(r.g.p2) + '</td><td class="n">' + vv(r.g.b) + '</td><td class="n tot">' + vv(t) + '</td><td class="sit ' + sitC(t) + '">' + sitT(t) + '</td></tr>';
  });
  h += '</tbody></table></div>';
  function nm(l) { return l.slice(0, 6).map(function (r) { return esc(r.a.nome); }).join(', ') + (l.length > 6 ? ' e mais ' + (l.length - 6) : ''); }
  var ds = '';
  if (rc.length) ds += '<p><b>Em recuperação:</b> ' + nm(rc) + '</p>';
  if (rp.length) ds += '<p><b>Reprovados:</b> ' + nm(rp) + '</p>';
  if (f2.length) ds += '<p><b>2+ faltas no ciclo:</b> ' + nm(f2) + '</p>';
  if (np.length) ds += '<p><b>Sem Prova 1 ou Prova 2:</b> ' + nm(np) + '</p>';
  if (dz.length) ds += '<p><b>Desistentes:</b> ' + nm(dz) + '</p>';
  if (cz.length) ds += '<p><b>Concluintes:</b> ' + nm(cz) + '</p>';
  h += '<div class="gdest"><h3>Destaques</h3>' + (ds || '<p>Nenhum destaque neste ciclo.</p>') + '</div>';
  ge.innerHTML = h;
}
document.getElementById('tabs').addEventListener('click', function (e) {
  var b = e.target.closest('button'); if (!b) return;
  vw = b.dataset.v; if (vw === 'g') gc = ci;
  calOpen = false; drawCal();
  mn.classList.toggle('vg', vw === 'g'); mn.classList.toggle('va', vw === 'a');
  syncTabs(); drawGeral(); drawAlunos();
});
ge.addEventListener('click', function (e) {
  var b = e.target.closest('.gd');
  if (b) { vw = 'l'; mn.classList.remove('vg'); syncTabs(); trocarData(b.dataset.d); }
});
ge.addEventListener('change', function (e) { if (e.target.id === 'gcic') { gc = +e.target.value; drawGeral(); } });

var showD = false, dTarget = null, dAtivo = true, dlg = document.getElementById('dlg');
function openD(id, dref) {
  var a = A.filter(function (x) { return x.id === id; })[0]; if (!a) return;
  dTarget = a; dAtivo = ativo(a, dref || date);
  document.getElementById('dh').textContent = dAtivo ? 'Registrar saída de ' + a.nome : 'Reativar ' + a.nome;
  document.getElementById('dp').textContent = dAtivo ? 'O aluno sai a partir da data abaixo. As aulas anteriores continuam valendo na frequência.' : 'O aluno volta a contar a partir da data abaixo. O período fora não vira falta.';
  document.getElementById('ddt').textContent = dAtivo ? 'Data de saída' : 'Retorno a partir de';
  document.getElementById('dmL').style.display = dAtivo ? 'flex' : 'none';
  document.getElementById('dm').value = 'd';
  document.getElementById('dd').value = dref || date;
  if (!dAtivo && S.d[a.id] && S.d[a.id].s) document.getElementById('dd').value = S.d[a.id].s;
  dlg.showModal();
}
rows.addEventListener('click', function (e) { var b = e.target.closest('.lnk'); if (b) openD(+b.dataset.a); });
document.getElementById('dno').addEventListener('click', function () { dlg.close(); });
document.getElementById('dyes').addEventListener('click', async function () {
  var v = document.getElementById('dd').value;
  if (!v || !dTarget) return;
  try {
    S = await API.mutar(dAtivo ? '/alunos/' + dTarget.id + '/saida' : '/alunos/' + dTarget.id + '/reativar',
      dAtivo ? { data: v, motivo: document.getElementById('dm').value } : { data: v });
    dlg.close(); render();
  } catch (e) { document.getElementById('dp').textContent = e.message; }
});
document.getElementById('shd').addEventListener('change', function () { showD = this.checked; render(); });

function openB(a) {
  var nm = function (i) { return document.getElementById(i); }, tv = 0, tp = 0, h = '';
  var LC = ciclosDe(sel);
  for (var i = 0; i < LC.length; i++) {
    var cid = LC[i].id, D = 0, P = 0, g = Gc(a, cid), t = total(g);
    for (var k in S.m) {
      var m = S.m[k]; if (!m.reg || (m.c | 0) !== cid) continue;
      var q = k.split('|'), tu = +q[0], d = q[1];
      if (!a.v.some(function (v) { return v.t === tu && d >= v.de && (!v.ate || d < v.ate); }) || des(a, d)) continue;
      D++; if (S.p[tu + '|' + d + '|' + a.id] === 'P') P++;
    }
    tv += D; tp += P;
    h += '<tr><td>' + esc(LC[i].nome) + '</td><td class="n">' + (D ? Math.round(P / D * 100) + '%<small>' + P + '/' + D + '</small>' : '–') + '</td><td class="n">' + vv(g.p1) + '</td><td class="n">' + vv(g.p2) + '</td><td class="n">' + vv(g.b) + '</td><td class="n tot">' + vv(t) + '</td></tr>';
  }
  nm('bh').textContent = 'Boletim de ' + a.nome;
  nm('bsub').textContent = 'Frequência geral: ' + (tv ? Math.round(tp / tv * 100) + '% (' + tp + ' de ' + tv + ' aulas)' : 'sem aulas registradas');
  nm('bt').innerHTML = h;
  document.getElementById('dlgB').showModal();
}
document.getElementById('bclose').addEventListener('click', function () { document.getElementById('dlgB').close(); });

var cmode = false, cSel = null, cq = document.getElementById('cq');
function statC(a) {
  var hj = hojeS(), lv = a.v[a.v.length - 1], x = S.d[a.id];
  if (des(a, hj)) return x.m === 'c' ? 'Concluiu em ' + dm2(x.s) : 'Desistente desde ' + dm2(x.s);
  if (lv && lv.de > hj) return 'Entra em ' + dm2(lv.de);
  if (lv && lv.ate && hj >= lv.ate) return 'Fora da turma';
  return 'Ativo';
}
function showC(on) {
  cmode = on; mn.classList.toggle('vc', on);
  document.getElementById('navC').classList.toggle('on', on);
  if (on) {
    document.getElementById('titulo').textContent = 'Consulta de aluno';
    document.getElementById('info').textContent = 'Digite o nome do aluno para ver turma, histórico, frequência e notas.';
    drawC(); cq.focus();
  }
}
function bolData(a, LC, base) {
  var o = { ciclos: LC.map(function (c) { return { id: c.id, nome: c.nome, D: 0, P: 0, g: Gc(a, c.id) }; }), aulas: [], D: 0, P: 0, F: 0 };
  var porId = {};
  o.ciclos.forEach(function (c) { porId[String(c.id)] = c; });
  for (var k in S.m) {
    var m = S.m[k]; if (!m.reg) continue;
    var q = k.split('|'), tu = +q[0], d = q[1];
    if (!a.v.some(function (v) { return v.t === tu && d >= v.de && (!v.ate || d < v.ate); }) || des(a, d)) continue;
    var p = S.p[tu + '|' + d + '|' + a.id];
    if (tu === base) {
      var cc = porId[String(m.c | 0)];
      if (cc) {
        cc.D++; o.D++; if (p === 'P') { cc.P++; o.P++; } if (p === 'F') o.F++;
      }
    }
    o.aulas.push({ d: d, t: tu, c: m.c | 0, tp: m.t, p: p });
  }
  o.aulas.sort(function (x, y) { return x.d < y.d ? 1 : -1; });
  return o;
}
function ficha(a) {
  var lv = a.v[a.v.length - 1], LC = ciclosDe(lv.t), b = bolData(a, LC, lv.t);
  var h = '<div class="fh"><h2>' + esc(a.nome) + '</h2><span class="badge">' + statC(a) + '</span></div>';
  h += '<div class="stats gsum"><span>Turma atual<b>' + nomeTurma(lv.t) + '</b></span><span>Aulas registradas<b>' + b.D + '</b></span><span>Frequência<b>' + (b.D ? Math.round(b.P / b.D * 100) + '%' : '–') + '</b></span><span>Faltas<b>' + b.F + '</b></span></div>';
  h += '<div class="fsec"><h3>Histórico de turmas</h3><div class="tw2"><table><thead><tr><th>Turma</th><th>Entrada</th><th>Saída</th></tr></thead><tbody>' + a.v.map(function (v) { return '<tr><td>' + nomeTurma(v.t) + '</td><td>' + (v.de < '0001' ? 'Desde o início' : dm2(v.de)) + '</td><td>' + (v.ate ? dm2(v.ate) : 'Atual') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  h += '<div class="fsec"><h3>Boletim por ciclo</h3><div class="tw2"><table><thead><tr><th>Ciclo</th><th class="n">Frequência</th><th class="n">Prova 1</th><th class="n">Prova 2</th><th class="n">Bônus</th><th class="n">Total</th><th>Situação</th></tr></thead><tbody>';
  b.ciclos.forEach(function (c) {
    var t = total(c.g), vz = !c.D && t == null && c.g.p1 == null && c.g.p2 == null;
    h += '<tr><td>' + esc(c.nome) + '</td><td class="n">' + (c.D ? Math.round(c.P / c.D * 100) + '%<small>' + c.P + '/' + c.D + '</small>' : '–') + '</td><td class="n">' + vv(c.g.p1) + '</td><td class="n">' + vv(c.g.p2) + '</td><td class="n">' + vv(c.g.b) + '</td><td class="n tot">' + vv(t) + '</td><td class="sit ' + (vz ? 'x' : sitC(t)) + '">' + (vz ? '–' : sitT(t)) + '</td></tr>';
  });
  h += '</tbody></table></div></div>';
  h += '<div class="fsec"><h3>Presença por aula</h3>' + (b.aulas.length ? '<div class="tw2 fscroll"><table><thead><tr><th>Data</th><th>Turma</th><th>Ciclo</th><th>Lançamento</th><th>Presença</th></tr></thead><tbody>' + b.aulas.map(function (x) { return '<tr><td>' + dm2(x.d) + '</td><td>' + nomeTurma(x.t) + '</td><td>' + esc(cicloNome(x.t, x.c)) + '</td><td>' + NT[x.tp] + '</td><td><span class="mk ' + (x.p || '') + '">' + (x.p === 'P' ? 'Presente' : x.p === 'F' ? 'Falta' : '–') + '</span></td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="gnone">Nenhuma aula registrada para este aluno.</p>') + '</div>';
  h += '<div class="fsec"><button class="btn alt" id="cgo" data-t="' + lv.t + '">Abrir na turma ' + nomeTurma(lv.t) + '</button></div>';
  return h;
}
async function drawC() {
  var q = cq.value.trim(), box = document.getElementById('cres'), fi = document.getElementById('cficha');
  if (q.length < 2) { box.innerHTML = '<p class="gnone">Digite ao menos 2 letras do nome.</p>'; fi.innerHTML = ''; return; }
  try {
    var lista = await API.busca(q);
    if (!lista.length) { box.innerHTML = '<p class="gnone">Nenhum aluno encontrado.</p>'; fi.innerHTML = ''; return; }
    if (lista.length === 1) cSel = lista[0].id;
    box.innerHTML = lista.slice(0, 12).map(function (a) {
      return '<button class="cr" data-id="' + a.id + '"' + (a.id === cSel ? ' aria-current="true"' : '') + '><span>' + esc(a.nome) + '</span><small>' + nomeTurma(a.turma) + ', ' + a.status + '</small></button>';
    }).join('') + (lista.length > 12 ? '<p class="gnone">Mostrando 12 de ' + lista.length + '. Refine a busca.</p>' : '');
    var s = S.al.filter(function (x) { return x.id === cSel; })[0];
    fi.innerHTML = s ? ficha(s) : '';
  } catch (e) { box.innerHTML = '<p class="gnone">' + e.message + '</p>'; }
}
cq.addEventListener('input', function () { cSel = null; drawC(); });
document.getElementById('cres').addEventListener('click', function (e) {
  var b = e.target.closest('.cr'); if (b) { cSel = +b.dataset.id; drawC(); }
});
document.getElementById('cficha').addEventListener('click', function (e) {
  var b = e.target.closest('#cgo'); if (!b) return;
  irParaTurma(+b.dataset.t); vw = 'a'; mn.classList.remove('vg'); mn.classList.add('va'); syncTabs(); drawAlunos();
});

function ib(act, id, label, d, cls, off) {
  var tt = off ? label + ' (indisponível: ' + off + ')' : label;
  return '<button class="ib' + (cls ? ' ' + cls : '') + '" data-act="' + act + '" data-id="' + id + '" title="' + tt + '" aria-label="' + tt + '"' + (off ? ' disabled' : '') + '><svg viewBox="0 0 24 24"><path d="' + d + '"/></svg></button>';
}
function drawAlunos() {
  if (vw !== 'a') return;
  var hj = hojeS(), mes = hj.slice(0, 7), at = AA(hj);
  var semF = at.filter(function (a) { return falt(a) === 0; }).length;
  var ent = A.filter(function (a) { var v = vin(a); return v && v.de && v.de.slice(0, 7) === mes; }).length;
  var dz = A.filter(function (a) { return des(a, hj) && S.d[a.id].m !== 'c'; }).length;
  var cz = A.filter(function (a) { return des(a, hj) && S.d[a.id].m === 'c'; }).length;
  var tr = A.filter(function (a) { var v = vin(a); return v && v.ate && hj >= v.ate; }).length;
  var h = '<div class="stats arow"><span>Turma<b>' + esc(nomeTurma(sel)) + '</b></span><span>Alunos<b>' + A.length + '</b></span><span>Ativos<b>' + at.length + '</b></span><span>Ativos sem faltas<b>' + semF + '</b></span><span>Entradas no mês<b>' + ent + '</b></span><span>Desistentes<b>' + dz + '</b></span><span>Concluintes<b>' + cz + '</b></span><span>Transferidos<b>' + tr + '</b></span></div>';
  h += '<div class="atop"><button class="btn alt" data-act="lista">Colar lista de nomes</button><button class="btn" data-act="novo">Novo aluno</button></div>';
  h += '<div class="tw2"><table><thead><tr><th>Aluno</th><th>Entrada na turma</th><th>Status</th><th style="text-align:right">Ações</th></tr></thead><tbody>';
  A.forEach(function (a) {
    var v = vin(a), st = 'Ativo', cl = 'a';
    var ac = ib('bol', a.id, 'Boletim', 'M6 3h9l4 4v14H6zM9 12h7M9 16h5') + ib('edit', a.id, 'Editar nome e entrada', 'M4 20h4l10-10-4-4L4 16zM13 7l4 4');
    if (v && v.ate && hj >= v.ate) {
      var nx = a.v[a.v.indexOf(v) + 1];
      st = 'Transferido em ' + dm2(v.ate) + (nx ? ' para ' + nomeTurma(nx.t) : ''); cl = 'x';
    } else if (v && v.de > hj) { st = 'Entra em ' + dm2(v.de); cl = 'x'; }
    else if (des(a, hj)) {
      var cc = S.d[a.id].m === 'c';
      st = cc ? 'Concluiu em ' + dm2(S.d[a.id].s) : 'Desistente desde ' + dm2(S.d[a.id].s); cl = cc ? 'c' : 'r';
    }
    ac += ib('mover', a.id, 'Mover de turma', 'M4 12h14M13 6l6 6-6 6', '', cl === 'a' ? '' : 'o aluno não está ativo na turma');
    if (cl === 'r' || cl === 'c') ac += ib('des', a.id, 'Reativar', 'M4 4v6h6M4 10a8 8 0 1 1 2 6');
    else ac += ib('des', a.id, 'Registrar saída', 'M9 4H5v16h4M16 8l4 4-4 4M20 12H9', '', cl === 'a' ? '' : 'o aluno não está ativo na turma');
    ac += ib('del', a.id, 'Excluir aluno', 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', 'bad', (a.v.length === 1 && semLanc(a)) ? '' : 'o aluno tem lançamentos ou movimentação');
    h += '<tr' + (cl === 'a' ? '' : ' class="off"') + '><td class="nome">' + esc(a.nome) + '</td><td>' + (v && v.de > '0001' ? dm2(v.de) : 'Desde o início') + '</td><td class="sit ' + (cl === 'c' ? 'a' : cl) + '">' + st + '</td><td class="acts"><div class="ibs">' + ac + '</div></td></tr>';
  });
  document.getElementById('alunosTab').innerHTML = h + '</tbody></table></div>';
}
var amode = '', aStu = null, dupOk = false, dlgA = document.getElementById('dlgA');
var qa = function (i) { return document.getElementById(i); };
function openA(mode, a) {
  amode = mode; aStu = a || null; dupOk = false;
  ['lN', 'lL', 'lT', 'lD'].forEach(function (i) { qa(i).style.display = 'none'; });
  qa('aw').textContent = ''; qa('an').value = ''; qa('al').value = ''; qa('ad').value = hojeS();
  var tx = {
    novo: ['Novo aluno', 'Cadastra o aluno na turma escolhida a partir da data de entrada. As aulas anteriores à entrada não contam para ele.'],
    lista: ['Colar lista de nomes', 'Um nome por linha. Todos entram na turma escolhida a partir da data de entrada.'],
    mover: ['Mover ' + (a ? a.nome : ''), 'Até a data escolhida o aluno continua nesta turma. A partir dela passa a contar na turma de destino. As notas acompanham o aluno.'],
    excluir: ['Excluir ' + (a ? a.nome : '') + '?', 'Cadastro sem nenhum lançamento. Ele será removido de vez.'],
    editar: ['Editar aluno', 'Altera o nome e a data de entrada na turma. As aulas anteriores à entrada não contam para ele. Deixe a data vazia para manter a atual.'],
    bloq: ['Não dá para excluir ' + (a ? a.nome : ''), 'Este aluno tem lançamentos ou movimentação. Registre a saída do aluno ou mova de turma.']
  }[mode];
  qa('ah').textContent = tx[0]; qa('ap').textContent = tx[1];
  qa('ays').style.display = mode === 'bloq' ? 'none' : '';
  qa('ano').textContent = mode === 'bloq' ? 'Fechar' : 'Cancelar';
  if (mode === 'novo' || mode === 'editar') qa('lN').style.display = 'flex';
  if (mode === 'editar') {
    qa('an').value = a.nome;
    var vv = vin(a);
    qa('lD').style.display = 'flex';
    qa('ldt').textContent = 'Entrada na turma';
    qa('ad').value = vv && vv.de > '0001' ? vv.de : '';
  }
  if (mode === 'lista') qa('lL').style.display = 'flex';
  if (mode === 'novo' || mode === 'lista' || mode === 'mover') {
    qa('lT').style.display = 'flex'; qa('lD').style.display = 'flex';
    qa('ldt').textContent = mode === 'mover' ? 'Transferência a partir de' : 'Entrada na turma';
    qa('lTt').textContent = mode === 'mover' ? 'Turma de destino' : 'Turma';
    qa('at').innerHTML = T.map(function (t) { return (mode === 'mover' && t.id === sel) ? '' : '<option value="' + t.id + '"' + (t.id === sel ? ' selected' : '') + '>' + esc(t.nome) + '</option>'; }).join('');
  }
  dlgA.showModal();
}
qa('alunosTab').addEventListener('click', function (e) {
  var b = e.target.closest('button[data-act]'); if (!b) return;
  var act = b.dataset.act, a = A.filter(function (x) { return x.id === +b.dataset.id; })[0];
  if (act === 'novo' || act === 'lista') openA(act);
  else if (act === 'bol') openB(a);
  else if (act === 'edit') openA('editar', a);
  else if (act === 'mover') openA('mover', a);
  else if (act === 'del') openA((a.v.length === 1 && semLanc(a)) ? 'excluir' : 'bloq', a);
  else if (act === 'des') openD(a.id, hojeS());
});
qa('ano').addEventListener('click', function () { dlgA.close(); });
qa('ays').addEventListener('click', async function () {
  var d = qa('ad').value, t = +qa('at').value, aw = qa('aw');
  aw.textContent = '';
  try {
    if (amode === 'editar') {
      var nn = qa('an').value.trim().slice(0, 40);
      if (!nn) { aw.textContent = 'Informe o nome.'; return; }
      await API.patch('/alunos/' + aStu.id, { nome: nn, turma: sel, de: d || null });
    } else if (amode === 'excluir') {
      await API.excluir('/alunos/' + aStu.id);
    } else if (amode === 'mover') {
      await API.post('/alunos/' + aStu.id + '/mover', { deTurma: sel, turma: t, data: d });
    } else {
      var nomes = (amode === 'novo' ? [qa('an').value] : qa('al').value.split('\n'))
        .map(function (x) { return x.trim().slice(0, 40).trim(); }).filter(Boolean);
      if (!nomes.length || !d) { aw.textContent = 'Informe o nome e a data de entrada.'; return; }
      var r = amode === 'novo'
        ? await API.post('/alunos', { nome: nomes[0], turma: t, data: d })
        : await API.post('/alunos/lista', { nomes: nomes.join('\n'), turma: t, data: d, confirmar: dupOk });
      if (r.estado) S = r.estado;
    }
    await atualizar();
    dlgA.close();
  } catch (e) {
    if (e.message.includes('Confirme de novo')) dupOk = true;
    aw.textContent = e.message;
  }
});

function regState(d) {
  var m = S.m[sel + '|' + d]; if (m && m.reg) return 'reg';
  for (var i = 0; i < A.length; i++) if (S.p[sel + '|' + d + '|' + A[i].id]) return 'par';
  return '';
}
function drawCal() {
  var el = document.getElementById('cal'); el.hidden = !calOpen;
  dt.setAttribute('aria-expanded', String(calOpen));
  if (!calOpen) return;
  if (lastDate !== date || !vm) {
    var d0 = new Date(date + 'T12:00:00');
    vm = { y: d0.getFullYear(), m: d0.getMonth() }; lastDate = date;
  }
  var y = vm.y, mo = vm.m, st = new Date(y, mo, 1).getDay(), n = new Date(y, mo + 1, 0).getDate(), hj = hojeS();
  var h = '<div class="ch"><button data-n="-1" aria-label="Mês anterior">&#8249;</button><b>' + MESES[mo] + ' de ' + y + '</b><button data-n="1" aria-label="Próximo mês">&#8250;</button></div><div class="cg">';
  ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].forEach(function (x) { h += '<span class="wd">' + x + '</span>'; });
  for (var i = 0; i < st; i++) h += '<span></span>';
  for (var d = 1; d <= n; d++) {
    var ds = y + '-' + pad(mo + 1) + '-' + pad(d), s = regState(ds), m = S.m[sel + '|' + ds];
    var tt = s === 'reg' ? 'Aula registrada: ' + cicloNome(sel, m.c) + ', ' + NT[m.t] : s === 'par' ? 'Presença lançada, aula não registrada' : '';
    h += '<button class="d' + (ds === date ? ' sel' : '') + (ds === hj ? ' hoje' : '') + '" data-d="' + ds + '"' + (tt ? ' title="' + tt + '"' : '') + '>' + d + (s ? '<i class="' + s + '"></i>' : '') + '</button>';
  }
  h += '</div><div class="leg"><span><i class="reg"></i>Aula registrada</span><span><i class="par"></i>Presença sem registro</span></div>';
  el.innerHTML = h;
}
dt.addEventListener('click', function (e) { e.stopPropagation(); calOpen = !calOpen; drawCal(); });
document.getElementById('cal').addEventListener('click', function (e) {
  e.stopPropagation();
  var b = e.target.closest('button'); if (!b) return;
  if (b.dataset.n) {
    vm.m += +b.dataset.n;
    if (vm.m < 0) { vm.m = 11; vm.y--; }
    if (vm.m > 11) { vm.m = 0; vm.y++; }
    drawCal(); return;
  }
  if (b.dataset.d) { calOpen = false; trocarData(b.dataset.d); }
});
document.addEventListener('click', function (e) { if (calOpen && !e.target.closest('.dwrap')) { calOpen = false; drawCal(); } });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && calOpen) { calOpen = false; drawCal(); } });

async function irParaTurma(i) {
  sel = Number(i);
  showC(false); vw = 'l';
  mn.classList.remove('vg'); mn.classList.remove('va');
  syncTabs();
  await trocarData(proximaAula(sel));
}
function rota() {
  var h = location.hash, m = /^#turma-(\d+)$/.exec(h);
  if (m && turma(+m[1])) irParaTurma(+m[1]);
  else if (h === '#consulta') showC(true);
  else render();
}
window.addEventListener('hashchange', rota);

(async function iniciar() {
  date = hojeS();
  var u = await Layout.montar('notas', {
    turmaAtual: function () { return sel; },
    consulta: function () { return cmode; },
    aoSelecionar: function (i) {
      if (location.hash === '#turma-' + i) irParaTurma(i);
      else location.hash = '#turma-' + i;
    },
    aoConsultar: function () { showC(true); history.replaceState(null, '', '#consulta'); }
  });
  if (!u) return;
  T = Layout.turmas;
  S = await API.estado();
  date = proximaAula(sel);
  var r = await API.dia(sel, date);
  S = r.estado;
  rota();
})();
