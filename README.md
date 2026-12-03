# Sistema Escolar – INPRO

Sistema escolar com **backend em Node.js/Express e SQLite** e **frontend estático em HTML/CSS/JS puro**. O navegador não guarda mais os dados: toda leitura e escrita passa pela API, onde ficam as regras de negócio e a autenticação.

Este arquivo está dentro da pasta `escola/`: os caminhos abaixo são relativos a ela. Os backups compactados ficam na raiz do projeto, fora desta pasta.

## Estrutura

```
escola/
├── backend/
│   ├── src/        servidor, rotas, regras de negócio, autenticação
│   │   ├── server.js   servidor Express, arquivos estáticos e API em /api
│   │   ├── routes.js   rotas da API
│   │   ├── regras.js   regras de negócio e leitura do estado
│   │   ├── auth.js     login, sessão em cookie httpOnly e scrypt
│   │   ├── db.js       conexão SQLite, schema e migrações
│   │   └── seed.js     dados de demonstração
│   ├── db/         schema.sql, migrations/ e escola.sqlite (fora do controle de versão)
│   └── package.json
└── frontend/
    ├── login.html, grade.html, notas.html
    ├── css/app.css          o único arquivo de estilo
    └── js/
        ├── api.js           todas as chamadas ao servidor
        ├── layout.js        menu lateral, topo, usuário e diálogo de reset
        └── paginas/         um arquivo de JS por página
```

## Como rodar

```bash
cd backend
npm install
npm start
```

Abra **http://localhost:3000/login.html**. Para usar outra porta: `PORT=8080 npm start` (no Windows, `$env:PORT=8080; npm start`). Para recarregar ao editar: `npm run dev`.

Entre com as credenciais do seu usuário, gerenciadas pelo administrador na tela **Usuários**. A página de login não mostra atalhos nem credenciais de demonstração.

## Rotas das páginas

| Página | Rota |
| --- | --- |
| Login | `/login.html` |
| Grade de turmas | `/grade.html` |
| Presença e notas | `/notas.html#turma-N` (N = id da turma) |
| Consulta aluno | `/notas.html#consulta` |
| Usuários (somente admin) | `/usuarios.html` |
| Acadêmico | `/academico.html` |

Sem login, qualquer página redireciona para `/login.html`. O botão de sair encerra a sessão.

O item **Resetar meus dados** do menu abre um diálogo com três confirmações (checkbox, digitar `RESET` e senha) e apaga somente as turmas do usuário da sessão, com seus ciclos, aulas, presenças e alunos vinculados. Depois do sucesso o diálogo **fecha e a página recarrega**; um aviso temporário mostra os totais removidos e o nome do backup, e pode ser fechado pelo usuário. Alunos que também pertencem a outro responsável são mantidos para não apagar dados alheios. Contas de usuário e o próximo id livre são preservados. **O administrador não pode usar este item** (a API retorna 403), para evitar apagar o cadastro da escola.

A navegação entre as páginas pelo menu lateral: **Início** (Grade de turmas), **Alunos** (Consulta aluno), **Turmas** (lista de turmas agrupada por curso), **Calendário**, **Acadêmico** (aba **Controle de aula**), **Relatório** (página nova, ainda sem conteúdo) e **Configurações** (Usuários, só para admin, e Resetar meus dados). Na **Grade**, clicar numa turma (card ou menu lateral) abre a página de Notas já nessa turma; o item **Alunos** abre a página de Notas na consulta. Nas **Notas**, o item **Turmas** troca a turma sem sair da página. O menu é igual em todas as páginas e o item da página atual fica destacado.

## Página 1: Grade de turmas

- Menu lateral **expansível**: recolhe para uma barra de ícones e o item "Turmas" abre e fecha a lista, **agrupada dinamicamente pelo curso** de cada turma (em ordem alfabética de curso). Ao criar uma turma com outro curso, o grupo correspondente aparece na barra lateral na hora.
- Usuário logado no rodapé do menu (nome, cargo e botão de sair) e em um chip no topo.
- Cards das turmas com **dia da semana**, **ciclo atual**, total de alunos, **número da aula do ciclo**, **cargo e nome do responsável** e frequência média **calculada pelo backend** a partir das aulas registradas (presentes ÷ alunos ativos de cada aula), carregados via `GET /api/turmas`. Sem nenhuma aula registrada, o card mostra "– (sem aulas registradas)". Os ciclos são **por turma**: uma turma específica pode usar outros ciclos, e o card mostra o primeiro deles.
- Clicar numa turma, no menu ou nos cards, abre a página de Presença e notas já nessa turma. Há busca por turma ou responsável.
- Botão **Nova turma** no topo e ícones de editar/excluir no canto de cada card abrem um diálogo com nome, curso, **dia da semana** (Segunda a Domingo) e **Ciclos da turma** (um por linha; os seis ciclos padrão vêm preenchidos). O **Responsável** é o próprio usuário logado e não é digitado; para o admin, o diálogo também traz o campo de responsável, e ele pode editar os dados de qualquer turma (as de outros usuários inclusive) e transferir o responsável quando quiser. A frequência não é digitada: ela é calculada pelo servidor. Não é possível remover um ciclo já usado por uma aula; basta renomeá-lo. A exclusão só é permitida para turmas sem alunos e sem **aulas registradas**; aulas em lançamento são removidas junto com a turma. Se houver alunos ou aulas travadas, a mensagem orienta o que fazer.
- No celular o menu vira uma gaveta. O tema segue a preferência do sistema e pode ser alternado pelo botão no canto inferior direito; a escolha manual fica lembrada no navegador (`aurora-tema`). As barras de rolagem usam as mesmas variáveis do tema (Chromium via `::-webkit-scrollbar` e Firefox via `scrollbar-color`). A barra lateral também acompanha: fundo claro e texto escuro no tema claro, fundo escuro e texto claro no tema escuro.

## Página 2: Presença e notas

Tem três abas, **Lançamento**, **Visão geral** e **Alunos**.

As três abas abrem com um **painel de resumo em cards**: uma grade de colunas iguais, com o rótulo pequeno em cima e o valor em destaque. Cada métrica fica em um card próprio, com espaçamento entre eles. A grade acompanha a largura da tela e passa a duas colunas no celular. Cada aba mostra métricas do seu próprio escopo, evitando repetir o mesmo número nas três.

### Lançamento

1. O professor escolhe a **turma** no menu lateral e a **data** da aula. Ao abrir uma turma, a data já vem na **próxima ocorrência do dia da semana da turma que ainda não tem aula registrada** (se a desta semana já foi registrada, pula para a semana seguinte). O campo de data abre um calendário próprio, com marcação das datas já registradas.
2. Escolhe o **ciclo** a que a aula pertence: Word, Excel, PowerPoint, Ferramentas Online, Canva ou Photoshop. Em uma data nova, o ciclo vem sugerido pela aula registrada imediatamente antes.
3. Escolhe o **tipo de lançamento**: Aula sem nota, Prova 1, Prova 2 ou Bônus. Só o campo do tipo escolhido fica editável, e os outros mostram o valor já lançado.
4. Marca **Presente** ou **Falta** de cada aluno ("Marcar todos presentes" ajuda, e quando todos já estão presentes o mesmo botão vira "Desmarcar todos", que limpa as marcações do dia).
5. Clica em **Registrar aula**, que trava presença, ciclo, tipo e notas daquela data. O mesmo botão vira **Editar aula** para destravar uma correção.

O painel de cards no topo mostra o escopo do dia: status da aula (Em lançamento ou Registrada), número da aula no ciclo (por exemplo, 3), Presentes, Ausentes e Frequência do dia.

### Regras de negócio

- **Registro:** só é permitido com todos os alunos ativos marcados como Presente ou Falta. Em dia de prova, os presentes também precisam ter a nota lançada.
- **Falta no dia da prova:** ao registrar uma Prova 1 ou Prova 2, quem estava com Falta recebe nota 0.
- **Escala:** as provas valem de 0 a 100 e o bônus de 0 a 20.
- **Total:** soma da Prova 1, da Prova 2 e do Bônus, limitada a 100. Só é calculado quando as duas provas existem.
- **Situação:** Aprovado com 90 ou mais, Recuperação de 70 a 89, Reprovado abaixo de 70 e Não lançado enquanto faltar prova.
- **Notas por ciclo:** Prova 1, Prova 2, Bônus, Total e Situação pertencem ao ciclo escolhido na aula. Cada ciclo começa vazio, sem limite de aulas e sem ordem obrigatória.
- **Faltas:** a coluna soma as faltas de todas as datas.
- **Frequência do dia:** alunos presentes divididos pelos alunos ativos naquela data. Sem nenhuma marcação, mostra "–".
- **2+ faltas:** alunos com duas ou mais faltas. Na Visão geral a contagem considera as faltas do ciclo.

### Saída do aluno

- O botão **Registrar saída**, na aba Alunos, define uma **data de saída** (que vem com a data de hoje e pode ser editada) e um **motivo**: *Desistiu* ou *Concluiu o curso*.
- Antes da saída, o aluno continua com presenças, faltas e notas, e elas pesam na frequência daquelas datas.
- A partir da saída, ele deixa de ser exigido para registrar a aula e sai dos totais. A caixa "Mostrar alunos que saíram" traz de volta, esmaecidos, os alunos que desistiram, concluíram o curso ou foram transferidos.
- **Reativar** define uma data de retorno. O período fora do curso não vira falta.

### Visão geral

Mostra o ciclo escolhido da turma, contando só aulas **registradas**:

- Painel de cards do ciclo: aulas registradas, frequência do ciclo, média das notas, aprovados, em recuperação, reprovados, sem nota e 2+ faltas no ciclo.
- Linha do tempo: um cartão por aula, com a data e a frequência daquele dia. Clicar leva ao lançamento daquela data.
- Matriz por aluno: uma coluna por aula (P ou F) e Faltas, Frequência, Prova 1, Prova 2, Bônus, Total e Situação. Aulas depois da saída de um desistente aparecem com traço.
- Destaques: em recuperação, 2+ faltas no ciclo, sem Prova 1 ou Prova 2, desistentes e concluintes.

### Alunos

Cadastro dos alunos da turma selecionada:

- **Painel de cards da turma:** turma selecionada, total de alunos, ativos, ativos sem faltas, entradas no mês, desistentes, concluintes e transferidos.
- **Boletim:** botão na linha que abre o boletim do aluno, com uma linha por ciclo (Word a Photoshop) e as colunas Frequência, Prova 1, Prova 2, Bônus e Total. A frequência do ciclo considera só as aulas registradas em que o aluno estava matriculado, em qualquer turma. Ciclos sem dados aparecem com traço.
- **Nome do aluno:** pode ser digitado livremente ao criar, colar lista ou editar, mas é gravado com no máximo 40 caracteres, incluindo espaços. O que passar é cortado.
- **Editar aluno:** botão na linha, que abre uma janela para alterar o nome e a **data de entrada na turma**. O nome novo aparece também nas aulas antigas; a data nova passa a valer para a frequência (as aulas anteriores à entrada não contam para o aluno). Deixar a data vazia mantém a atual, e a data não pode ser igual ou posterior à saída da turma.
- **Novo aluno e colar lista:** informa turma e data de entrada. As aulas anteriores à entrada não contam para o aluno. Nomes repetidos na mesma turma geram um aviso, que pode ser confirmado.
- **Mover:** turma de destino e data de transferência. Até a data o aluno continua na turma antiga, com presenças e faltas valendo ali. A partir dela passa a contar na nova. As notas acompanham o aluno.
- **Registrar saída e reativar:** saída com data e motivo (desistiu ou concluiu o curso), e reativação a partir de uma data.
- **Excluir:** só para cadastro sem nenhum lançamento de presença ou nota, e sem histórico de movimentação. Com lançamentos, usa-se desistente.

### Consulta aluno

O item **Consulta aluno** do menu lateral abre uma busca de alunos de todas as turmas:

- Digite pelo menos 2 letras do nome. A busca ignora maiúsculas e acentos, e aceita partes do nome em qualquer ordem.
- Cada resultado mostra a turma atual e o status (Ativo, Desistente, Concluiu ou Fora da turma). Clicar abre a ficha do aluno.
- A ficha tem o resumo (turma atual, aulas registradas, frequência e faltas), o histórico de turmas, o boletim por ciclo (frequência, Prova 1, Prova 2, Bônus, Total e Situação) e a lista de presença por aula.
- O botão "Abrir na turma" leva à aba Alunos da turma atual do aluno.

## Página 3: Acadêmico — Controle de aula

A página **Acadêmico** tem a aba **Controle de aula**, onde o professor anota num campo curto o **conteúdo ministrado** de cada aula:

- Escolhe a **turma** e a **data** — a data já abre na próxima ocorrência do dia da semana da turma que ainda não tem aula registrada.
- Ao lado aparecem o dia da semana, o **ciclo** sugerido (o da última aula registrada, ou o primeiro da turma) e o **número da aula no ciclo** quando ela já está registrada.
- O campo **Conteúdo ministrado** aceita até 160 caracteres, com contador; `Enter` também salva.
- Salvar cria a aula **em lançamento** quando ela ainda não existe — dá para anotar o conteúdo antes ou depois da chamada, sem marcar presença. Salvar vazio apaga o conteúdo e **não** cria aula.
- Abaixo, **Últimos registros da turma** lista as aulas registradas ou com conteúdo (data, dia, número da aula, ciclo e conteúdo). Clicar numa linha carrega o registro no formulário para editar.
- A lixeira de cada linha **exclui o registro** (a linha da aula) depois de uma confirmação. Fica indisponível para **aula registrada** (é preciso destravar em Notas) e para aulas com **presença lançada** — nesses casos a API responde 409 e explica o que fazer. Para apagar só o texto, basta salvar o campo vazio.
- Cada usuário grava somente nas próprias turmas; nas demais a API responde 403.

O conteúdo fica na própria linha da aula (`aulas.conteudo`, migração `008`), a mesma chave usada por presença e notas — pronto para alimentar o relatório/PDF semanal da coordenação.

## API

Todas as rotas abaixo exigem a sessão (cookie `aurora_sid`), exceto login e sessão.

| Método | Rota | Uso |
| --- | --- | --- |
| POST | `/api/login` | autentica e cria a sessão |
| POST | `/api/logout` | encerra a sessão |
| GET | `/api/sessao` | usuário logado |
| GET | `/api/estado` | estado completo (notas, presenças, aulas, alunos) |
| GET | `/api/turmas` | turmas com resumo para a Grade |
| POST | `/api/turmas` | criar turma, com array `ciclos` opcional |
| PATCH | `/api/turmas/:id` | editar turma e ciclos; o admin edita qualquer turma e pode trocar o `usuario_id` |
| DELETE | `/api/turmas/:id` | excluir turma vazia (sem alunos e sem aulas) |
| GET | `/api/turmas/:turma/dia?data=aaaa-mm-dd` | aula do dia e ciclo sugerido (somente leitura) |
| POST | `/api/aulas/presenca` / `/api/aulas/nota` / `/api/aulas/todos` | marcações e notas do lançamento |
| POST | `/api/aulas/ciclo` / `/api/aulas/tipo` | ciclo e tipo da aula |
| POST | `/api/aulas/registrar` / `/api/aulas/editar` | trava/destrava a aula |
| POST | `/api/aulas/conteudo` | conteúdo ministrado da aula (turma + data) |
| POST | `/api/aulas/excluir` | exclui o registro da aula (em lançamento, sem presença) |
| POST | `/api/alunos` / `/api/alunos/lista` | novo aluno e colar lista |
| PATCH | `/api/alunos/:id` | editar nome |
| POST | `/api/alunos/:id/mover` | transferir de turma |
| POST | `/api/alunos/:id/saida` / `/api/alunos/:id/reativar` | saída e retorno |
| DELETE | `/api/alunos/:id` | excluir cadastro sem lançamentos |
| GET | `/api/alunos/busca?q=` / `/api/alunos/:id/ficha` | consulta de alunos |
| GET | `/api/usuarios` | lista de usuários (somente admin) |
| POST | `/api/usuarios` | criar usuário (somente admin) |
| PATCH | `/api/usuarios/:id` | editar usuário e senha (somente admin) |
| DELETE | `/api/usuarios/:id` | excluir usuário (somente admin) |
| POST | `/api/reset` | apagar só os dados do usuário da sessão (tripla confirmação) |

As rotas de escrita devolvem o estado atualizado; o frontend o usa para redesenhar a tela. A linha de `aulas` para uma turma/data é criada na primeira escrita daquela data — abrir a página para consultar não cria registro.

## Dados

Os dados ficam no SQLite em `backend/db/escola.sqlite`, criado na primeira execução. O arquivo está fora do controle de versão por `db/.gitignore`. Antes de um reset, o servidor grava uma cópia em `db/backups/` (fora do controle de versão por `db/backups/.gitignore`). `db/schema.sql` contém as tabelas e `db/migrations/` aplica as migrações pendentes na subida do servidor.

Tabelas: `usuarios`, `sessoes`, `turmas`, `ciclos`, `alunos`, `aluno_turma`, `aulas`, `presencas`, `notas_ciclo`, `saidas`, `meta` e `migracoes`. As migrações `002_ciclos_por_turma.sql`, `003_dono_das_turmas.sql`, `004_remover_professor.sql`, `005_turma_nas_presencas_e_notas.sql`, `006_ciclos_com_id.sql` e `008_conteudo_aula.sql` criaram os ciclos, definiram o responsável, removeram o campo de professor, escoparam presença e nota por turma, deram id estável a cada ciclo e adicionaram o conteúdo ministrado em `aulas.conteudo`, mantendo os dados existentes.

Cada linha de `ciclos` tem um `id` próprio; `aulas.ciclo` e `notas_ciclo.ciclo` guardam esse id, não a posição na lista. Assim renomear, reordenar ou apagar um ciclo do meio não desalinha aulas e notas. Na Grade, os ciclos são editados em linhas com botões de subir, descer e remover; um ciclo com aulas ou notas lançadas não pode ser removido (a API responde 409 e nada é alterado).

Na primeira execução, `src/seed.js` semeia as turmas com o admin como responsável, os 119 alunos e as notas iniciais do ciclo Word, com a mesma distribuição do template anterior. `src/auth.js` garante que exista o usuário `admin`; as credenciais atuais são as definidas pelo administrador. Não há mais `localStorage` nem chave `escola-aurora-notas`: o estado agora vem da API.

Ids: alunos de exemplo usam `índiceDaTurma × 100 + posição`; alunos criados recebem ids a partir de 1000 e nunca mudam, mesmo ao transferir de turma.

O banco atual é preservado: não é recriado sem pedido explícito. Mudanças de estrutura entram por migração, mantendo turmas, alunos, aulas e presenças existentes.

O isolamento usa o responsável da turma como âncora: alunos com vínculo em turmas de dois responsáveis ficam visíveis para ambos, e as notas acompanham o aluno quando ele é transferido. Presenças e aulas são filtradas pela turma e pela data do vínculo.

## Estado atual

- Migração concluída: as páginas antigas na raiz do projeto (`Escola Aurora – Turmas.html` e `Escola Aurora – Presença e notas.html`) ficaram apenas como referência visual; o servidor não as serve.
- Banco local restaurado a partir do backup com os dados reais: 11 turmas, 68 alunos e 89 presenças. Há 1 nota lançada (turma 10, ciclo "teste").
- Verificado com execução real: login pelo formulário, Grade com 7 cards, abertura de turma com 18 alunos, marcação de presença persistida após recarregar, registrar/editar aula, nota salva, novo aluno, consulta com ficha, Visão geral e logout.
- CRUD de turmas verificado na API e na interface: criar, editar (incluindo turma com id 7, fora da sequência inicial) e excluir turma vazia; exclusão de turma com alunos barrada com mensagem explicativa.
- A navegação por turma usa o **id** da turma (`#turma-N`), não a posição na lista, para continuar funcionando após criações e exclusões. As turmas do menu lateral abrem em Notas também a partir da Grade e da tela de Usuários.
- Frequência da Grade verificada: sem aulas mostra "–"; com uma aula toda presente mostra 100%; com 18 presentes e 1 falta em duas aulas mostra 97%; corrigir a falta volta a 100%.
- Ciclo atual verificado: sem aulas mostra Word; ao trocar o ciclo de uma aula em 04/12 para Excel o card passou a mostrar Excel; ao registrar outra aula em 05/12 com Canva, o card passou a mostrar Canva (a aula mais recente manda).
- Cadastro de turma sem campo Sala: o diálogo tem apenas Nome, Curso, Dia da semana e Professor, e a exclusão/criação/edição foram testadas sem esse dado.
- Ciclos por turma verificados: turma criada com `Módulo A/B/C` mostrou esses ciclos no card e no seletor da página de Notas; ciclo índice 2 foi aceito e índice 5 recusado; remover ciclo em uso foi barrado; dados anteriores (8 turmas, 2 aulas, 34 presenças) foram preservados pela migração.
- Barra lateral verificada: turmas agrupadas por curso em ordem alfabética; criar uma turma do curso Logística acrescentou o grupo "Logística" sem recarregar, e excluir a turma removeu o grupo. O submenu Turmas começa recolhido; ao abrir, o painel rola até o fim; clicar numa turma abre a turma em Notas.
- Usuários verificados: o admin viu o item Usuários no menu e criou/editou/excluiu usuários pela interface; usuários comuns receberam 403 na API e não viram o item; excluir a própria conta ou rebaixar o único admin foi barrado. Na tela, o botão de excluir da própria linha e do único admin fica desabilitado, e o seletor de perfil do único admin travado.
- Turma sem campo Professor verificada: criar/editar pela API e pela interface funcionou sem esse dado, e o card passou a mostrar apenas "Responsável: Administrador".
- Boletim com um único ciclo verificado: a tabela mostrou só a linha "Hardware", sem linhas `undefined`; a ficha da API também devolveu apenas esse ciclo.
- Exclusão de turma verificada: turma "teste" com 0 alunos e 2 aulas desmarcadas (em lançamento) foi excluída com sucesso após a correção; a mensagem agora fala em aulas registradas.
- Reset em popup verificado: item do menu abriu o diálogo, botão habilitou só com checkbox + `RESET` + senha, senha errada mostrou erro sem apagar e Cancelar fechou. Fechamento automático testado com resposta simulada: diálogo fechou, página recarregou e o aviso com o backup apareceu e pode ser dispensado.
- Card verificado: mostrou "0 alunos | Aula do ciclo: 0" e "Professor de Informática: Giovani" (cargo do responsável, vindo de `usuarios.cargo`); se o cargo estiver vazio, cai para "Responsável: nome". com uma aula registrada no ciclo, o número passou a 1 e voltou a 0 após remover a aula de teste.
- Identidade visual: INPRO, com logotipo "I" no login e no menu; cores inalteradas.
- Tema verificado: botão presente em todas as páginas; claro → escuro → claro alterou `data-theme` e as cores, e a escolha persistiu após recarregar.
- Reset verificado: usuário de teste com 1 turma/1 aluno/1 aula foi resetado com checkbox + `RESET` + senha; backup automático foi criado; seus dados, os usuários reais e a turma alheia ficaram intactos; confirmações erradas retornaram 400/401 sem apagar nada. A tela mostra os novos totais e `BroadcastChannel('aurora-reset')` recarrega as abas de Grade/Notas abertas, para o painel não ficar com dados antigos.
- Botão **Editar aula** verificado: com a aula registrada, presença/notas/ciclo/tipo ficam desabilitados, mas o botão continua ativo para destravar; o admin também destrava e edita aulas de turmas de outros responsáveis. A aula de teste foi travada novamente.
- Isolamento verificado com dois usuários de teste: cada um via só suas turmas; o admin via todas e podia editar dados de qualquer turma (presença, notas, alunos e cadastro da turma), inclusive transferir o responsável; a transferência de responsável funcionou e o estado foi restaurado.
- Escopo por turma verificado: presença passou a ser única por (turma, data, aluno) e nota por (turma, ciclo, aluno); `POST /aulas/nota` agora recusa aluno que não está ativo na turma; `GET /turmas/:turma/dia` exige ser o responsável; excluir usuário com turma e reset do admin retornam 403/409 amigáveis; migrações 001–005 aplicam em banco novo sem erro.
- Ciclos com id estável verificados (migração 006): inverter a ordem dos 6 ciclos da turma 0 pela API preservou os ids (1–6) e depois a ordem original; remover ciclo com aula/nota lançada na turma 10 retornou 409 sem alterar nada; adicionar e remover ciclo novo na turma 10 funcionou (novo id 61, removido sem sobra); na tela de Notas a nota lançada no PowerPoint continuou no PowerPoint; o editor de ciclos da Grade mostra linhas com subir/descer/remover, sem textarea; migração 006 aplicada em banco novo e no banco real sem perda (11 turmas, 68 alunos, 8 aulas, 89 presenças, 1 nota).
- Menu lateral verificado: o submenu **Turmas** começa recolhido e a seta abre/fecha; com ele recolhido, Grade, Turmas, Consulta aluno, Resetar meus dados e Usuários ficam todos visíveis; o painel lateral rola quando o conteúdo passa da altura da janela; clicar numa turma na tela de Usuários (ou Grade) abre a turma em Notas (`notas.html#turma-N`).
- Regras que divergem alinhadas (Bloco 2): `defC()` passou a considerar só a última aula **registrada** (igual ao backend); o frontend não usa mais as colunas antigas `alunos.p1/p2/b` como fallback (nota só vem de `notas_ciclo`); o modo morto `soLeitura` e o texto "Somente leitura" foram removidos; `POST /alunos/:id/reativar` recusa data de retorno igual ou anterior à saída (400) e os alunos 1085/1086 foram normalizados; a ficha da API já filtra por turma e matrícula.
- Página **Calendário** verificada: grade mensal (dom–sáb) com navegação ‹ ›; cada dia mostra o número e um contador de aulas; dia de hoje destacado; clique no dia abre os detalhes com um card por turma (ciclo, tipo, presença) e o card abre a turma em Notas; sem overflow no celular.
- Painéis de resumo padronizados nas três abas: cada métrica em um card próprio, em grade de colunas alinhadas, com rótulo acima do valor. Em telas largas, o Lançamento usa 5 colunas, a Visão geral usa 4×2 e Alunos usa 4 colunas; abaixo de ~1240px a grade cai para 3 colunas e, no celular, para 2 colunas.
- Estatísticas sem repetição entre abas: o **Lançamento** mostra o dia (Aula, Aula do ciclo, Presentes, Ausentes e Frequência do dia); a **Visão geral** mostra o ciclo (Aulas registradas, Frequência do ciclo, Média das notas, Aprovados, Em recuperação, Reprovados, Sem nota e 2+ faltas no ciclo); a aba **Alunos** mostra o cadastro (Turma, Alunos, Ativos, Ativos sem faltas, Entradas no mês, Desistentes, Concluintes e Transferidos).
- Regra de pontuação verificada: `Total = Prova 1 + Prova 2 + Bônus`, limitado a 100. A situação continua Aprovado a partir de 90, Recuperação de 70 a 89 e Reprovado abaixo de 70.
- Dia da semana verificado (migração 007): `turmas.turno` virou `dia_semana` e os valores foram convertidos pelo prefixo do nome (SEG→Segunda … SÁB→Sábado); criar, editar e excluir turma funcionaram, turma sem dia retornou 400 e o banco manteve as contagens. Ao abrir uma turma a data cai na próxima ocorrência do dia dela sem aula registrada (`TER 20H` pulou para 22/12 com 08/12 e 15/12 já registradas). Cada dia tem cor própria (Segunda azul, Terça verde-água, Quarta mostarda, Quinta vermelho, Sexta roxo, Sábado rosa, Domingo oliva), igual na Grade e no Calendário e com variante para o tema escuro.
- Data de entrada do aluno editável: o diálogo de edição do aluno passou a ter o campo **Entrada na turma**; alterar 30/11 para 07/12 atualizou a coluna e o status ("Entra em 07/12/2026"), e voltar para 30/11 restaurou; data malformada retornou 400 e data vazia manteve a atual.
- Controle de aula verificado (Acadêmico): salvar conteúdo criou a aula em lançamento e o texto voltou após recarregar; a lista de registros mostrou data, dia, número da aula e ciclo, e clicar na linha carregou o registro no formulário; conteúdo vazio apagou sem criar aula; data malformada retornou 400, turma sem permissão 403 e o texto foi cortado em 160 caracteres; a tela de Notas continuou funcionando com o campo novo no estado. A lixeira abriu a confirmação e removeu o registro (aula e conteúdo) sem tocar na linha selecionada; aula registrada e aula com presença ficam com a lixeira desabilitada e a API responde 409; data sem aula → 404.
- Card da Grade com ciclo de nome longo: o texto do ciclo passou a ter 12px de respiro do dia da semana e as linhas quebradas ficam alinhadas à direita (antes encostavam no dia e a segunda linha caía para a esquerda). O dia da semana fica alinhado com a primeira linha do ciclo. Testado em 1356px, 900px e 420px de largura, nos temas claro e escuro. O mesmo ajuste foi aplicado ao nome do ciclo nos cards do Calendário.
- Backups compactados ficam na raiz do projeto (fora de `escola/`) com nome `escola-aurora-backup-YYYYMMDD-HHMM.zip`. Cada entrega gera um arquivo **novo**, sem sobrescrever os anteriores, para permitir recuperação rápida. O mais recente é o arquivo com maior timestamp nessa raiz.

## Limitações e próximos passos

- Todos os usuários compartilham **o mesmo arquivo** `escola.sqlite`, mas os dados são **isolados por responsável da turma** (`turmas.usuario_id`). Professor/coordenação veem e editam só turmas próprias. O admin **vê e edita todas as turmas** (presença, notas, alunos e cadastro), podendo ainda transferir o responsável de uma turma.
- As contas são locais e a senha do administrador foi definida por ele na tela Usuários. Para produção, usar cadastro real, recuperação de senha e HTTPS.
- A autenticação usa sessão em cookie httpOnly; para produção, usar HTTPS e armazenamento de sessão mais robusto.
- Ideias pendentes: reabertura de aula registrada só pela coordenação, exportação em CSV ou PDF e regra de reprovação por frequência mínima.
