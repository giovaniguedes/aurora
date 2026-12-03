// Gestão de usuários — somente administrador (o backend valida o perfil).
let usuarios = [];
let modo = '', alvo = null;
const dlg = document.getElementById('dlgU');
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const msg = (t) => { document.getElementById('msg').textContent = t || ''; };
const perfilNome = { admin: 'Administrador', coordenador: 'Coordenação', professor: 'Professor' };

function desenhar() {
  const totalAdmins = usuarios.filter((u) => u.perfil === 'admin').length;
  document.getElementById('linhas').innerHTML = usuarios.map((u) => {
    const proprio = u.id === Layout.usuario.id;
    const ultimoAdmin = u.perfil === 'admin' && totalAdmins === 1;
    const motivoExclusao = proprio ? 'Você não pode excluir sua própria conta.' : ultimoAdmin ? 'Não dá para excluir o único administrador.' : '';
    return `
    <tr>
      <td class="nome">${esc(u.nome)}</td>
      <td>${esc(u.login)}</td>
      <td>${esc(u.cargo)}</td>
      <td class="perfil ${u.perfil}">${perfilNome[u.perfil] || u.perfil}</td>
      <td class="acts"><div class="ibs">
        <button class="ib" data-act="editar" data-id="${u.id}" title="Editar usuário" aria-label="Editar usuário"><svg viewBox="0 0 24 24"><path d="M4 20h4l10-10-4-4L4 16zM13 7l4 4"/></svg></button>
        <button class="ib bad" data-act="excluir" data-id="${u.id}" title="${motivoExclusao || 'Excluir usuário'}" aria-label="${motivoExclusao || 'Excluir usuário'}" ${motivoExclusao ? 'disabled' : ''}><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button>
      </div></td>
    </tr>`;
  }).join('');
}
async function recarregar() {
  usuarios = await API.usuarios();
  desenhar();
}
function abrir(mode, u) {
  modo = mode; alvo = u || null;
  document.getElementById('uaw').textContent = '';
  document.getElementById('uperfil').disabled = false;
  const campos = ['ulN', 'ulL', 'ulS'];
  const visivel = mode !== 'excluir';
  campos.forEach((id) => { document.getElementById(id).style.display = visivel ? '' : 'none'; });
  document.getElementById('uc').parentElement.style.display = visivel ? '' : 'none';
  document.getElementById('uperfil').parentElement.style.display = visivel ? '' : 'none';
  if (mode === 'novo') {
    document.getElementById('uh').textContent = 'Novo usuário';
    document.getElementById('up').textContent = 'O login serve para entrar no sistema. A senha deve ter ao menos 4 caracteres.';
    document.getElementById('un').value = '';
    document.getElementById('ul').value = '';
    document.getElementById('ul').disabled = false;
    document.getElementById('us').value = '';
    document.getElementById('usLbl').textContent = 'Senha (mínimo 4)';
    document.getElementById('uc').value = 'Sem cargo';
    document.getElementById('uperfil').value = 'professor';
  } else if (mode === 'editar') {
    document.getElementById('uh').textContent = 'Editar usuário';
    document.getElementById('up').textContent = 'Deixe a senha em branco para manter a atual.';
    document.getElementById('un').value = u.nome;
    document.getElementById('ul').value = u.login;
    document.getElementById('ul').disabled = true;
    document.getElementById('us').value = '';
    document.getElementById('usLbl').textContent = 'Senha (em branco = manter)';
    document.getElementById('uc').value = u.cargo;
    document.getElementById('uperfil').value = u.perfil;
    const totalAdmins = usuarios.filter((x) => x.perfil === 'admin').length;
    if (u.perfil === 'admin' && totalAdmins === 1) {
      document.getElementById('uperfil').disabled = true;
      document.getElementById('up').textContent = 'Deixe a senha em branco para manter a atual. Não dá para rebaixar o único administrador.';
    }
  } else {
    document.getElementById('uh').textContent = 'Excluir usuário';
    document.getElementById('up').textContent = `Excluir ${u.nome}? A conta não poderá mais entrar no sistema. Você não pode excluir sua própria conta nem o único administrador.`;
  }
  dlg.showModal();
}
document.getElementById('novoUsuario').addEventListener('click', () => abrir('novo'));
document.getElementById('uno').addEventListener('click', () => dlg.close());
document.getElementById('linhas').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-act]');
  if (!b) return;
  const u = usuarios.find((x) => x.id === Number(b.dataset.id));
  if (u) abrir(b.dataset.act, u);
});
document.getElementById('uyes').addEventListener('click', async () => {
  const aw = document.getElementById('uaw');
  aw.textContent = '';
  try {
    if (modo === 'excluir') await API.excluir('/usuarios/' + alvo.id);
    else {
      const corpo = {
        nome: document.getElementById('un').value,
        cargo: document.getElementById('uc').value,
        perfil: document.getElementById('uperfil').value,
        senha: document.getElementById('us').value
      };
      if (modo === 'novo') {
        corpo.login = document.getElementById('ul').value;
        await API.post('/usuarios', corpo);
      } else await API.patch('/usuarios/' + alvo.id, corpo);
    }
    await recarregar();
    dlg.close();
  } catch (e) {
    aw.textContent = e.message;
  }
});
(async function iniciar() {
  const u = await Layout.montar('usuarios');
  if (!u) return;
  if (u.perfil !== 'admin') {
    document.getElementById('novoUsuario').disabled = true;
    msg('Somente o administrador pode gerenciar usuários.');
  }
  await recarregar();
})().catch((e) => msg(e.message));
