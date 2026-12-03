// Menu lateral, topo e usuário logado — compartilhado por grade.html e notas.html.
// Quando outro tab faz reset, recarrega este painel para não mostrar dados antigos.
let canalReset = null;
if (typeof BroadcastChannel !== 'undefined') {
  canalReset = new BroadcastChannel('aurora-reset');
  canalReset.onmessage = () => location.reload();
}
const Layout = {
  turmas: [],
  usuario: null,
  pagina: '',
  opcoes: {},

  async montar(pagina, opcoes = {}) {
    this.pagina = pagina;
    this.opcoes = opcoes;
    const s = await API.sessao();
    if (!s.usuario) { location.href = '/login.html'; return null; }
    this.usuario = s.usuario;
    this.mostrarAvisoReset();
    this.turmas = await API.turmas();
    this.pintar();
    this.ouvir();
    return this.usuario;
  },

  iniciais(nome) {
    return nome.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  },

  pintar() {
    const u = this.usuario;
    const side = document.getElementById('side');
    if (!side) return;
    const grade = this.pagina === 'grade';
    const notas = this.pagina === 'notas';
    const admin = this.usuario?.perfil === 'admin';
    const hash = location.hash;
    const consulta = !!(this.opcoes.consulta?.() || hash === '#consulta');
    const ativo = (p) => (p ? ' class="item on"' : ' class="item"');
    const esc = (x) => String(x ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    const ordenadas = [...this.turmas].sort((a, b) =>
      String(a.curso || '').localeCompare(String(b.curso || ''), 'pt-BR') || a.id - b.id);
    let cursoAtual = null;
    const sub = ordenadas.map((t) => {
      const n = String(t.alunos);
      let bloco = '';
      if ((t.curso || '') !== cursoAtual) {
        cursoAtual = t.curso || '';
        bloco += `<h3>${esc(cursoAtual || 'Sem curso')}</h3>`;
      }
      const nome = esc(t.nome);
      if (grade) return bloco + `<a class="tbtn" href="notas.html#turma-${t.id}"><span>${nome}</span><small>${n}</small></a>`;
      return bloco + `<button class="tbtn" data-k="${t.id}"${notas && this.opcoes.turmaAtual?.() === t.id ? ' aria-current="true"' : ''}><span>${nome}</span><small>${n}</small></button>`;
    }).join('');
    const grupo = (id, rotulo, icone, itens, on) => `
        <button class="item${on ? ' on' : ''}" data-grupo="${id}" aria-expanded="false" aria-controls="sub-${id}">
          ${icone}<span class="lbl">${rotulo}</span><svg class="chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>
        </button>
        <div class="sub" id="sub-${id}">${itens}</div>`;
    const icInicio = '<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9H4z"/></svg>';
    const icAlunos = '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.2"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/></svg>';
    const icTurmas = '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>';
    const icCal = '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/></svg>';
    const icAcad = '<svg viewBox="0 0 24 24"><path d="M3 8l9-4 9 4-9 4z"/><path d="M7 11v4.5c0 1.7 2.2 3 5 3s5-1.3 5-3V11"/></svg>';
    const icRel = '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M2 20h20"/></svg>';
    const icConf = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/></svg>';
    const confItens = `${admin ? '<a class="tbtn" href="usuarios.html">Usuários</a>' : ''}<button class="tbtn" id="navReset" type="button">Resetar meus dados</button>`;
    side.innerHTML = `
      <div class="brand"><span class="logo" aria-hidden="true">I</span><span>INPRO</span></div>
      <button class="toggle" id="toggle" aria-label="Recolher menu" aria-expanded="true"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button>
      <nav>
        <a${ativo(grade)} href="grade.html">${icInicio}<span class="lbl">Início</span></a>
        <a class="item${notas && consulta ? ' on' : ''}" id="navC" href="notas.html#consulta">${icAlunos}<span class="lbl">Alunos</span></a>
        ${grupo('gTurmas', 'Turmas', icTurmas, sub, false)}
        <a class="item${this.pagina === 'calendario' ? ' on' : ''}" href="calendario.html">${icCal}<span class="lbl">Calendário</span></a>
        <a class="item${this.pagina === 'academico' ? ' on' : ''}" href="academico.html">${icAcad}<span class="lbl">Acadêmico</span></a>
        <a class="item${this.pagina === 'relatorio' ? ' on' : ''}" href="relatorio.html">${icRel}<span class="lbl">Relatório</span></a>
        ${grupo('gConf', 'Configurações', icConf, confItens, this.pagina === 'usuarios')}
      </nav>
      <div class="user">
        <span class="avatar" aria-hidden="true">${this.iniciais(u.nome)}</span>
        <div class="uinfo"><b>${u.nome}</b><span>${u.cargo}</span></div>
        <button class="out" id="sair" aria-label="Sair da conta" title="Sair"><svg viewBox="0 0 24 24"><path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/></svg></button>
      </div>`;
    document.querySelectorAll('[data-usuario]').forEach((el) => {
      el.textContent = u.nome.split(' ').slice(0, 2).join(' ');
    });
    document.querySelectorAll('[data-avatar]').forEach((el) => { el.textContent = this.iniciais(u.nome); });
    this.pintarSub();
    this.criarDialogReset();
    this.wire(true);
  },

  criarDialogReset() {
    if (document.getElementById('dlgReset')) return;
    const d = document.createElement('dialog');
    d.id = 'dlgReset';
    d.innerHTML = `
      <h3 class="perigo">Resetar meus dados</h3>
      <p>Vão ser removidas <b>somente as suas turmas</b>, com ciclos, aulas, presenças e alunos vinculados. Turmas de outros usuários e as contas ficam intactas.</p>
      <p>Antes de apagar, o servidor salva uma cópia do banco em <code>db/backups/</code>. Depois disso, a única recuperação é restaurar essa cópia.</p>
      <label class="chk"><input type="checkbox" id="rCheck"> Entendo que meus dados serão apagados e que não há desfazer pela tela.</label>
      <label class="campo">Digite <b>RESET</b> para confirmar <input id="rTexto" type="text" autocomplete="off" placeholder="RESET"></label>
      <label class="campo">Senha do usuário <input id="rSenha" type="password" autocomplete="current-password"></label>
      <p class="aw" id="rMsg" role="alert"></p>
      <p class="rResultado" id="rResultado"></p>
      <p class="rTotais" id="rTotais"></p>
      <div class="da">
        <button class="btn alt" id="rCancelar" type="button">Cancelar</button>
        <button class="btn perigo-btn" id="rBotao" type="button" disabled>Apagar meus dados</button>
      </div>
      <p><a class="lnk" id="rIr" href="grade.html" hidden>Ir para a Grade</a></p>`;
    document.body.appendChild(d);
    const $ = (id) => document.getElementById(id);
    $('rCancelar').addEventListener('click', () => d.close());
    const atualizar = () => {
      $('rMsg').textContent = '';
      $('rBotao').disabled = !($('rCheck').checked && $('rTexto').value.trim() === 'RESET' && $('rSenha').value.length > 0);
    };
    ['rCheck', 'rTexto', 'rSenha'].forEach((id) => {
      $(id).addEventListener('input', atualizar);
      $(id).addEventListener('change', atualizar);
    });
    $('rBotao').addEventListener('click', async () => {
      $('rBotao').disabled = true;
      $('rMsg').textContent = '';
      try {
        const r = await API.request('/reset', {
          metodo: 'POST',
          corpo: {
            confirmacao: $('rTexto').value.trim(),
            confirmado: $('rCheck').checked,
            senha: $('rSenha').value
          },
          redirecionar401: false
        });
        const q = r.removido || {};
        const aviso = {
          backup: r.backup,
          turmas: q.turmas || 0,
          alunos: q.alunos || 0,
          aulas: q.aulas || 0
        };
        $('rResultado').textContent = `Pronto. ${aviso.turmas} turma(s), ${aviso.alunos} aluno(s) e ${aviso.aulas} aula(s) removidos. Backup: ${aviso.backup}.`;
        try { sessionStorage.setItem('aurora-reset-resultado', JSON.stringify(aviso)); } catch (e) { /* storage bloqueado */ }
        ['rCheck', 'rTexto', 'rSenha'].forEach((id) => { $(id).disabled = true; });
        if (canalReset) canalReset.postMessage({ tipo: 'reset' });
        d.close();
        location.reload();
        return;
      } catch (e) {
        $('rMsg').textContent = e.message;
        $('rBotao').disabled = false;
      }
    });
  },

  mostrarAvisoReset() {
    let dados = null;
    try {
      const raw = sessionStorage.getItem('aurora-reset-resultado');
      sessionStorage.removeItem('aurora-reset-resultado');
      if (raw) dados = JSON.parse(raw);
    } catch (e) { return; }
    if (!dados) return;
    const aviso = document.createElement('div');
    aviso.className = 'toast-reset';
    aviso.innerHTML = `<b>Dados resetados.</b> ${dados.turmas} turma(s), ${dados.alunos} aluno(s) e ${dados.aulas} aula(s) removidos. Backup: <code>${String(dados.backup).replace(/</g, '&lt;')}</code> <button type="button" aria-label="Fechar aviso">×</button>`;
    aviso.querySelector('button').addEventListener('click', () => aviso.remove());
    document.body.appendChild(aviso);
  },

  abrirReset() {
    this.criarDialogReset();
    const d = document.getElementById('dlgReset');
    d.showModal();
    document.getElementById('rCheck').focus();
  },

  pintarSub() {
    document.querySelectorAll('#sub-gTurmas .tbtn[aria-current="true"]').forEach((b) => b.removeAttribute('aria-current'));
    if (this.pagina === 'notas' && !this.opcoes.consulta?.()) {
      const b = document.querySelector(`#sub-gTurmas .tbtn[data-k="${this.opcoes.turmaAtual?.()}"]`);
      if (b) b.setAttribute('aria-current', 'true');
    }
  },

  ouvir() {
    if (this._ouvindo) return;
    this._ouvindo = true;
    document.addEventListener('click', (e) => {
      const b = e.target.closest('#sair');
      if (b) {
        API.post('/logout').finally(() => { location.href = '/login.html'; });
        return;
      }
      const g = e.target.closest('[data-grupo]');
      if (g) {
        const alvo = document.getElementById('sub-' + g.dataset.grupo);
        const aberto = alvo?.classList.toggle('open');
        g.setAttribute('aria-expanded', String(!!aberto));
        document.querySelectorAll('[data-grupo]').forEach((b) => {
          if (b === g) return;
          b.setAttribute('aria-expanded', 'false');
          document.getElementById('sub-' + b.dataset.grupo)?.classList.remove('open');
        });
        return;
      }
      const r = e.target.closest('#navReset');
      if (r) {
        this.abrirReset();
        document.getElementById('app')?.classList.remove('open');
        return;
      }
      const t = e.target.closest('.sub .tbtn[data-k]');
      if (t) {
        if (this.opcoes.aoSelecionar) {
          e.preventDefault();
          this.opcoes.aoSelecionar(Number(t.dataset.k));
        } else if (t.tagName === 'BUTTON') {
          location.href = 'notas.html#turma-' + t.dataset.k;
        }
        document.getElementById('app')?.classList.remove('open');
      }
      const c = e.target.closest('#navC');
      if (c && this.opcoes.aoConsultar) {
        e.preventDefault();
        this.opcoes.aoConsultar();
        document.getElementById('app').classList.remove('open');
      }
    });
    document.addEventListener('DOMContentLoaded', () => this.wire());
    this.wire();
  },

  wire(rebind = false) {
    const app = document.getElementById('app');
    const tog = document.getElementById('toggle');
    if (!app || !tog || (!rebind && this._wire)) return;
    this._wire = true;
    tog.addEventListener('click', () => {
      const r = app.classList.toggle('rail');
      tog.setAttribute('aria-expanded', String(!r));
      tog.setAttribute('aria-label', r ? 'Expandir menu' : 'Recolher menu');
    });
    if (!this._menuWire) {
      document.getElementById('menuM')?.addEventListener('click', () => app.classList.add('open'));
      document.getElementById('scrim')?.addEventListener('click', () => app.classList.remove('open'));
      this._menuWire = true;
    }
  }
};
window.Layout = Layout;
