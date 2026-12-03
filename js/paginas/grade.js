// Grade de turmas: lista, busca e gestão das turmas, com dados vindos da API.
let T = [];
const COR = { Segunda: 'var(--d-seg)', 'Terça': 'var(--d-ter)', Quarta: 'var(--d-qua)', Quinta: 'var(--d-qui)', Sexta: 'var(--d-sex)', 'Sábado': 'var(--d-sab)', Domingo: 'var(--d-dom)' };
const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const PADRAO_CICLOS = ['Word', 'Excel', 'PowerPoint', 'Ferramentas Online', 'Canva', 'Photoshop'];
const grid = document.getElementById('grid');
const q = document.getElementById('q');
const dlg = document.getElementById('dlgT');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const porId = (id) => T.find((t) => t.id === Number(id));
let modo = '', alvo = null, usuariosAdmin = [];
const ehAdmin = () => Layout.usuario?.perfil === 'admin';
const podeGerenciar = () => true;
const tcls = document.getElementById('tcls');
let ciclosEdit = [];
function renderCiclos() {
  tcls.innerHTML = ciclosEdit.map((c, i) => `
    <div class="tcrow" data-id="${c.id == null ? '' : c.id}">
      <input class="tcn" type="text" maxlength="40" value="${esc(c.nome)}" aria-label="Nome do ciclo">
      <button type="button" class="ib" data-mv="-1" aria-label="Subir ciclo" ${i === 0 ? 'disabled' : ''}>↑</button>
      <button type="button" class="ib" data-mv="1" aria-label="Descer ciclo" ${i === ciclosEdit.length - 1 ? 'disabled' : ''}>↓</button>
      <button type="button" class="ib bad" data-rm="1" aria-label="Remover ciclo" ${ciclosEdit.length <= 1 ? 'disabled' : ''}>×</button>
    </div>`).join('');
}
function coletarCiclos() {
  ciclosEdit = Array.from(tcls.querySelectorAll('.tcrow')).map((row) => ({
    id: row.dataset.id ? Number(row.dataset.id) : null,
    nome: row.querySelector('input').value
  }));
}

function cartoes() {
  const s = q.value.trim().toLowerCase();
  const L = T.filter((t) => !s || `${t.nome} ${t.cargo || ''} ${t.responsavel || ''}`.toLowerCase().includes(s));
  document.getElementById('titulo').textContent = 'Todas as turmas';
  const al = L.reduce((a, t) => a + t.alunos, 0);
  document.getElementById('resumo').textContent =
    `${L.length} ${L.length === 1 ? 'turma' : 'turmas'}, ${al} alunos matriculados`;
  grid.innerHTML = L.length ? L.map((t) => `
    <article class="card" data-id="${t.id}" style="--c:${COR[t.dia_semana] || COR.Segunda}" tabindex="0" role="link" aria-label="Abrir turma ${esc(t.nome)}">
      <div class="card-acts">
        <button class="ib" data-act="editar" ${podeGerenciar(t) ? '' : 'title="Transferir responsável"'} aria-label="${podeGerenciar(t) ? 'Editar turma' : 'Transferir responsável'}"><svg viewBox="0 0 24 24"><path d="M4 20h4l10-10-4-4L4 16zM13 7l4 4"/></svg></button>
        <button class="ib bad" data-act="excluir" title="Excluir turma" aria-label="Excluir turma" ${podeGerenciar(t) ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button>
      </div>
      <h2>${esc(t.nome)}</h2><p>${esc(t.curso)}</p>
      <div class="row"><span class="dia">${esc(t.dia_semana)}</span><span title="Ciclo atual: ${esc(t.ciclo)}">Ciclo: ${esc(t.ciclo)}</span></div>
      <div class="row"><span>${t.alunos} alunos</span><span>Aula do ciclo: ${t.aulaCiclo || 0}</span></div>
      <div class="bar" title="Frequência média"><i style="width:${t.freq || 0}%"></i></div>
      <p style="margin-top:4px;font-size:13px">Frequência média: ${t.freq == null ? '– (sem aulas registradas)' : t.freq + '%'}</p>
      <p style="margin-top:2px;font-size:12px;color:var(--muted)">${esc(t.cargo && t.cargo !== 'Sem cargo' ? t.cargo : 'Responsável')}: ${esc(t.responsavel)}</p>
    </article>`).join('') : '<p class="empty">Nenhuma turma encontrada. Tente outro nome ou limpe a busca.</p>';
}
q.addEventListener('input', cartoes);

function abrir(mode, t) {
  modo = mode; alvo = t ? t.id : null;
  dlg.classList.toggle('estreito', mode === 'excluir');
  document.getElementById('taw').textContent = '';
  document.getElementById('tcampos').style.display = '';
  ['tn', 'tc', 'tt'].forEach((id) => { document.getElementById(id).closest('label').style.display = ''; });
  document.getElementById('ulResp').style.display = ehAdmin() ? '' : 'none';
  document.getElementById('tresp').innerHTML = usuariosAdmin.map((u) => `<option value="${u.id}">${esc(u.nome)}</option>`).join('');
  document.getElementById('tyes').style.display = '';
  document.getElementById('tyes').textContent = 'Salvar';
  document.getElementById('tno').textContent = 'Cancelar';
  if (mode === 'novo') {
    document.getElementById('th').textContent = 'Nova turma';
    document.getElementById('tp').textContent = 'A turma é criada com os dados abaixo. O responsável é o usuário logado e aparece no card da Grade.';
    document.getElementById('tn').value = '';
    document.getElementById('tc').value = 'Informática';
    document.getElementById('tt').value = DIAS[new Date().getDay()];
    ciclosEdit = PADRAO_CICLOS.map((nome) => ({ id: null, nome }));
    renderCiclos();
    document.getElementById('tresp').value = String(Layout.usuario.id);
  } else if (mode === 'editar') {
    document.getElementById('th').textContent = 'Editar turma';
    document.getElementById('tp').textContent = 'Os dados valem também para as aulas e os alunos desta turma.';
    document.getElementById('tn').value = t.nome;
    document.getElementById('tc').value = t.curso;
    document.getElementById('tt').value = t.dia_semana;
    const det = (t.ciclos_detalhe && t.ciclos_detalhe.length)
      ? t.ciclos_detalhe
      : (t.ciclos || PADRAO_CICLOS).map((nome) => ({ id: null, nome }));
    ciclosEdit = det.map((c) => ({ id: c.id, nome: c.nome }));
    renderCiclos();
    document.getElementById('tresp').value = String(t.usuario_id || '');
  } else {
    ciclosEdit = [];
    renderCiclos();
    document.getElementById('th').textContent = 'Excluir turma';
    document.getElementById('tp').textContent = `A turma ${t.nome} será removida. Só é possível excluir uma turma sem alunos e sem aulas.`;
    document.getElementById('tcampos').style.display = 'none';
    document.getElementById('tyes').textContent = 'Excluir';
  }
  dlg.showModal();
}
document.getElementById('novaTurma').addEventListener('click', () => abrir('novo'));
document.getElementById('tno').addEventListener('click', () => dlg.close());
tcls.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const linhas = Array.from(tcls.querySelectorAll('.tcrow'));
  const i = linhas.indexOf(b.closest('.tcrow'));
  if (i < 0) return;
  coletarCiclos();
  if (b.dataset.rm) {
    if (ciclosEdit.length <= 1) return;
    ciclosEdit.splice(i, 1);
  } else {
    const j = i + Number(b.dataset.mv);
    if (j < 0 || j >= ciclosEdit.length) return;
    const [movido] = ciclosEdit.splice(i, 1);
    ciclosEdit.splice(j, 0, movido);
  }
  renderCiclos();
});
document.getElementById('tadd').addEventListener('click', () => {
  coletarCiclos();
  if (ciclosEdit.length >= 12) { document.getElementById('taw').textContent = 'Máximo de 12 ciclos por turma.'; return; }
  ciclosEdit.push({ id: null, nome: '' });
  renderCiclos();
  tcls.lastElementChild?.querySelector('input')?.focus();
});
grid.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-act]');
  const card = e.target.closest('.card');
  if (!card) return;
  const t = porId(card.dataset.id);
  if (!t) return;
  if (b) { abrir(b.dataset.act === 'editar' ? 'editar' : 'excluir', t); return; }
  location.href = 'notas.html#turma-' + t.id;
});
grid.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  const card = e.target.closest('.card');
  if (card) location.href = 'notas.html#turma-' + card.dataset.id;
});
const corpo = () => {
  coletarCiclos();
  return {
    nome: document.getElementById('tn').value,
    curso: document.getElementById('tc').value,
    dia_semana: document.getElementById('tt').value,
    usuario_id: Number(document.getElementById('tresp').value),
    ciclos: ciclosEdit.map((c) => ({ id: c.id, nome: c.nome }))
  };
};
async function recarregar() {
  T = await API.turmas();
  Layout.turmas = T;
  Layout.pintar();
  cartoes();
}
document.getElementById('tyes').addEventListener('click', async () => {
  try {
    if (modo === 'novo') await API.post('/turmas', corpo());
    else if (modo === 'editar') await API.patch('/turmas/' + alvo, corpo());
    else await API.excluir('/turmas/' + alvo);
    await recarregar();
    dlg.close();
  } catch (e) {
    document.getElementById('taw').textContent = e.message;
  }
});

(async function iniciar() {
  await Layout.montar('grade');
  if (ehAdmin()) usuariosAdmin = await API.usuarios();
  await recarregar();
})();
