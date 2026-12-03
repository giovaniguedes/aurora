// Todas as chamadas ao servidor ficam aqui. v=20261203b
const API = {
  // No GitHub Pages (ou outro domínio) aponta para a API; no servidor local usa /api.
  base: /^(https?:)?\/\//.test(location.origin) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)
    ? 'https://inprofessor.com.br/api'
    : '/api',
  async request(caminho, { metodo = 'GET', corpo, redirecionar401 = true } = {}) {
    let resp;
    try {
      resp = await fetch(this.base + caminho, {
        method: metodo,
        credentials: 'include',
        headers: corpo === undefined ? {} : { 'Content-Type': 'application/json' },
        body: corpo === undefined ? undefined : JSON.stringify(corpo)
      });
    } catch (e) {
      throw new Error('Não foi possível falar com o servidor. Ele está rodando?');
    }
    let dados = {};
    try { dados = await resp.json(); } catch (e) { /* resposta sem corpo */ }
    if (resp.status === 401 && redirecionar401 && !location.pathname.endsWith('login.html')) {
      location.href = '/login.html';
      throw new Error(dados.erro || 'Sessão expirada.');
    }
    if (!resp.ok) throw new Error(dados.erro || `Erro ${resp.status}.`);
    return dados;
  },
  sessao: () => API.request('/sessao'),
  estado: () => API.request('/estado'),
  turmas: () => API.request('/turmas'),
  dia: (turma, data) => API.request(`/turmas/${turma}/dia?data=${encodeURIComponent(data)}`),
  usuarios: () => API.request('/usuarios'),
  busca: (q) => API.request(`/alunos/busca?q=${encodeURIComponent(q)}`),
  ficha: (id) => API.request(`/alunos/${id}/ficha`),
  post: (caminho, corpo) => API.request(caminho, { metodo: 'POST', corpo }),
  patch: (caminho, corpo) => API.request(caminho, { metodo: 'PATCH', corpo }),
  excluir: (caminho) => API.request(caminho, { metodo: 'DELETE' }),
  // Toda mutação devolve o estado atualizado do servidor.
  async mutar(caminho, corpo) {
    const r = await API.post(caminho, corpo);
    return r.estado || API.estado();
  }
};
window.API = API;
