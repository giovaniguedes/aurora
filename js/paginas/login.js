// Página de login: uma única forma de entrar, sem atalhos de demonstração.
const form = document.getElementById('form');
const msg = document.getElementById('msg');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  msg.textContent = '';
  try {
    const r = await API.post('/login', {
      login: document.getElementById('login').value,
      senha: document.getElementById('senha').value
    });
    if (r.usuario) location.href = '/grade.html';
  } catch (erro) {
    msg.textContent = erro.message;
  }
});
API.sessao().then((s) => { if (s.usuario) location.href = '/grade.html'; }).catch(() => {});
