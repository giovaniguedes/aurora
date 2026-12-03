// Acadêmico — Controle de aula: conteúdo ministrado por turma e data.
const el = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const hojeS = () => iso(new Date());
const dm = (s) => s.split('-').reverse().join('/');
const DIAS = { Domingo: 0, Segunda: 1, 'Terça': 2, Quarta: 3, Quinta: 4, Sexta: 5, 'Sábado': 6 };
const NOMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

let T = [], S = null, turma = 0, avisoTimer = null;

const turmaObj = (id) => T.find((t) => t.id === id);
function cicloNome(t, c) {
  const det = (turmaObj(t)?.ciclos_detalhe || []).find((x) => x.id === c);
  return det ? det.nome : '–';
}
function cicloSugerido(id, data) {
  let melhor = null;
  for (const k in S.m) {
    const [t, d] = k.split('|');
    const m = S.m[k];
    if (+t !== id || !m.reg || d >= data) continue;
    if (!melhor || d > melhor.d) melhor = { d, c: m.c };
  }
  if (melhor) return melhor.c;
  const det = turmaObj(id)?.ciclos_detalhe || [];
  return det.length ? det[0].id : null;
}
// Próxima data da turma (dia da semana dela) que ainda não tem aula registrada.
function proxima(id) {
  const t = turmaObj(id);
  const alvo = t ? DIAS[t.dia_semana] : null;
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  if (alvo != null) d.setDate(d.getDate() + ((alvo - d.getDay() + 7) % 7));
  for (let i = 0; i < 104; i++) {
    const s = iso(d);
    const m = S.m[id + '|' + s];
    if (!m || !m.reg) return s;
    d.setDate(d.getDate() + 7);
  }
  return iso(d);
}
function numAula(id, data, ciclo) {
  let n = 0;
  for (const k in S.m) {
    const [t, d] = k.split('|');
    const m = S.m[k];
    if (+t === id && m.reg && m.c === ciclo && d <= data) n++;
  }
  return n;
}
function aviso(texto, erro) {
  const a = el('aviso');
  a.textContent = texto || '';
  a.classList.toggle('erro', !!erro);
  clearTimeout(avisoTimer);
  if (texto) avisoTimer = setTimeout(() => { a.textContent = ''; }, 3200);
}

function render() {
  const d = el('dta').value;
  if (!d) return;
  const m = S.m[turma + '|' + d] || { t: 'n', reg: false, c: null, o: '' };
  const ciclo = m.c != null ? m.c : cicloSugerido(turma, d);
  const n = m.reg ? numAula(turma, d, ciclo) : 0;
  el('ct').value = m.o || '';
  el('cont').textContent = String((m.o || '').length);
  const dia = NOMES[new Date(d + 'T12:00:00').getDay()];
  el('resumoAula').innerHTML = esc(dia) + ' · Ciclo: <b>' + esc(cicloNome(turma, ciclo)) + '</b> · ' +
    (n ? 'Aula ' + n + ' do ciclo' : 'Aula ainda não registrada') + ' · ' + (m.reg ? 'registrada' : 'em lançamento');
  tabela();
}

function temPresenca(t, d) {
  const pre = t + '|' + d + '|';
  for (const k in S.p) if (k.indexOf(pre) === 0) return true;
  return false;
}
function botaoExcluir(x) {
  const off = x.reg ? 'aula registrada: destrave em Notas'
    : temPresenca(turma, x.d) ? 'tem presença lançada em Notas' : '';
  const tt = off ? 'Excluir registro (indisponível: ' + off + ')' : 'Excluir registro';
  return '<button class="ib bad" data-del="' + x.d + '" title="' + tt + '" aria-label="' + tt + '"' + (off ? ' disabled' : '') + '>' +
    '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button>';
}

function tabela() {
  const regs = Object.keys(S.m)
    .map((k) => { const [t, d] = k.split('|'); const m = S.m[k]; return { turma: +t, d, tipo: m.t, reg: m.reg, c: m.c, o: m.o }; })
    .filter((x) => x.turma === turma && (x.reg || x.o))
    .sort((a, b) => b.d.localeCompare(a.d))
    .slice(0, 20);
  const tb = el('tabReg').querySelector('tbody');
  if (!regs.length) {
    tb.innerHTML = '<tr><td colspan="6" class="gnone">Nenhum registro ainda. Salve o conteúdo da primeira aula.</td></tr>';
    return;
  }
  tb.innerHTML = regs.map((x) => '<tr data-d="' + x.d + '"><td>' + dm(x.d) + '</td><td>' +
    NOMES[new Date(x.d + 'T12:00:00').getDay()] + '</td><td>' +
    (x.reg ? numAula(turma, x.d, x.c) : '–') + '</td><td>' + esc(cicloNome(turma, x.c)) + '</td>' +
    '<td class="ct">' + (x.o ? esc(x.o) : '<span class="vazio">sem conteúdo</span>') + '</td>' +
    '<td class="acts"><div class="ibs">' + botaoExcluir(x) + '</div></td></tr>').join('');
}

el('trm').addEventListener('change', () => {
  turma = +el('trm').value;
  el('dta').value = proxima(turma);
  render();
});
el('dta').addEventListener('change', render);
el('ct').addEventListener('input', () => {
  el('cont').textContent = String(el('ct').value.length);
  if (el('aviso').textContent) aviso('');
});
el('ct').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); el('salvar').click(); }
});
el('salvar').addEventListener('click', async () => {
  const d = el('dta').value;
  if (!d) return aviso('Escolha a data da aula.', true);
  const btn = el('salvar');
  btn.disabled = true;
  try {
    const r = await API.post('/aulas/conteudo', { turma, data: d, conteudo: el('ct').value });
    S = r.estado || await API.estado();
    render();
    aviso(r.conteudo ? 'Conteúdo salvo.' : 'Conteúdo removido.');
  } catch (e) {
    aviso(e.message, true);
  } finally {
    btn.disabled = false;
  }
});
el('tabReg').addEventListener('click', (e) => {
  const del = e.target.closest('button[data-del]');
  if (del) { abrirExcluir(del.dataset.del); return; }
  const tr = e.target.closest('tr[data-d]');
  if (!tr) return;
  el('dta').value = tr.dataset.d;
  render();
  el('ct').focus();
});

let delData = '';
function abrirExcluir(d) {
  const m = S.m[turma + '|' + d] || {};
  delData = d;
  el('xerro').textContent = '';
  el('xsub').textContent = 'O registro de ' + dm(d) + (m.c != null ? ' (' + cicloNome(turma, m.c) + ')' : '') +
    ' será removido' + (m.o ? ' junto com o conteúdo "' + m.o + '"' : '') + '.';
  el('dlgX').showModal();
}
el('xno').addEventListener('click', () => el('dlgX').close());
el('xyes').addEventListener('click', async () => {
  if (!delData) return;
  const btn = el('xyes');
  btn.disabled = true;
  try {
    const r = await API.post('/aulas/excluir', { turma, data: delData });
    S = r.estado || await API.estado();
    el('dlgX').close();
    render();
    aviso('Registro excluído.');
  } catch (e) {
    el('xerro').textContent = e.message;
  } finally {
    btn.disabled = false;
  }
});

(async function iniciar() {
  const u = await Layout.montar('academico');
  if (!u) return;
  T = Layout.turmas || [];
  if (!T.length) {
    el('controle').innerHTML = '<p class="gnone">Nenhuma turma cadastrada ainda. Crie uma turma na Grade para começar.</p>';
    return;
  }
  S = await API.estado();
  el('trm').innerHTML = T.map((t) => '<option value="' + t.id + '">' + esc(t.nome) + '</option>').join('');
  turma = T[0].id;
  el('trm').value = String(turma);
  el('dta').value = proxima(turma);
  render();
})();
