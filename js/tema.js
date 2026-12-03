// Tema claro/escuro: segue o sistema até o usuário escolher, e lembra a escolha.
const Tema = {
  chave: 'aurora-tema',
  oficial: null,

  ler() {
    try { return localStorage.getItem(this.chave); } catch (e) { return null; }
  },
  salvar(valor) {
    try { localStorage.setItem(this.chave, valor); } catch (e) { /* navegador sem storage */ }
  },

  init() {
    const salvo = this.ler();
    if (salvo === 'dark' || salvo === 'light') document.documentElement.dataset.theme = salvo;
    this.criarBotao();
    this.atualizar();
    if (this.oficial) this.oficial.addEventListener('change', () => this.atualizar());
  },

  escuro() {
    const atual = document.documentElement.dataset.theme;
    if (atual === 'dark') return true;
    if (atual === 'light') return false;
    return this.oficial ? this.oficial.matches : false;
  },

  criarBotao() {
    if (document.getElementById('temaBtn')) return;
    const b = document.createElement('button');
    b.id = 'temaBtn';
    b.className = 'tema-btn';
    b.type = 'button';
    b.addEventListener('click', () => this.alternar());
    document.body.appendChild(b);
  },

  alternar() {
    const proximo = this.escuro() ? 'light' : 'dark';
    document.documentElement.dataset.theme = proximo;
    this.salvar(proximo);
    this.atualizar();
  },

  atualizar() {
    if (!this.oficial && typeof matchMedia === 'function') {
      this.oficial = matchMedia('(prefers-color-scheme: dark)');
      this.oficial.addEventListener('change', () => this.atualizar());
    }
    const b = document.getElementById('temaBtn');
    if (!b) return;
    const escuro = this.escuro();
    b.innerHTML = escuro
      ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/></svg>'
      : '<svg viewBox="0 0 24 24"><path d="M20 15a8 8 0 1 1-8-11 7 7 0 0 0 8 11z"/></svg>';
    b.title = escuro ? 'Usar tema claro' : 'Usar tema escuro';
    b.setAttribute('aria-label', b.title);
  }
};
Tema.init();
