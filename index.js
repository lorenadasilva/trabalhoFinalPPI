import express from "express";
import cookieParser from "cookie-parser";
import session from "express-session";

const app = express();
const porta = 3000;

/* BASE DE DADOS EM MEMÓRIA */
let listaEquipes = [];
let listaJogadores = [];

/* CONFIGURAÇÕES */
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(session({
  secret: "chave-secreta-lol",
  resave: true,
  saveUninitialized: true,
  cookie: { maxAge: 1000 * 60 * 30 } // 30 minutos
}));

/* AUTENTICAÇÃO */
function autenticar(req, res, next) {
  if (req.session?.usuario?.logado) return next();
  res.redirect("/login");
}

/* CSS */
const cssGlobal = `
<style>
body{background:#0f0f0f;color:#fff;font-family:Arial;padding:20px}
.container{max-width:1000px;margin:auto}
.nav{background:#121212;border-left:6px solid #f1c40f;padding:15px;margin-bottom:15px}
.nav a{color:#f1c40f;text-decoration:none;margin-left:10px}
.card{background:#121212;padding:20px;border-radius:6px}
label{color:#f1c40f;font-weight:bold}
input,select,button{width:100%;padding:10px;margin-bottom:10px}
button{background:#f1c40f;border:none;font-weight:bold;cursor:pointer}
table{width:100%;border-collapse:collapse;margin-top:10px}
th{background:#f1c40f;color:#000}
td,th{padding:10px;border-bottom:1px solid #333}
a{color:#f1c40f}
</style>
`;

/* LOGIN */
app.get("/login", (req, res) => {
  res.send(`
  <!doctype html><html><head>${cssGlobal}</head>
  <body>
    <div class="container">
      <div class="card">
        <form method="POST">
          <label>Usuário</label>
          <input name="nome" required>
          <label>Senha</label>
          <input type="password" name="senha" required>
          <button>Entrar</button>
        </form>
      </div>
    </div>
  </body></html>
  `);
});

app.post("/login", (req, res) => {
  req.session.usuario = { logado: true, nome: req.body.nome };
  res.redirect("/");
});

app.get("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/login"));
});

/* MENU */
app.get("/", autenticar, (req, res) => {
  const ultimo = req.cookies.ultimo || "Primeiro acesso";
  res.cookie("ultimo", new Date().toLocaleString());

  res.send(`
  <!doctype html><html><head>${cssGlobal}</head>
  <body>
    <div class="container">
      <div class="nav">
        Menu |
        <a href="/nova-equipe">Cadastrar Equipe</a>
        <a href="/equipes">Listar Equipes</a>
        <a href="/novo-jogador">Cadastrar Jogador</a>
        <a href="/jogadores">Jogadores</a>
        <a href="/logout">Sair</a>
      </div>

      <div class="card">
        Último acesso: ${ultimo}
      </div>
    </div>
  </body></html>
  `);
});

/* CADASTRO DE EQUIPE */
app.get("/nova-equipe", autenticar, (req, res) => {
  res.send(`
  <!doctype html><html><head>${cssGlobal}</head>
  <body>
    <div class="container">
      <div class="card">
        <form method="POST">
          <label>Nome da equipe</label>
          <input name="nome" required>

          <label>Capitão responsável</label>
          <input name="capitao" required>

          <label>Telefone / WhatsApp</label>
          <input name="telefone" required>

          <button>Cadastrar</button>
        </form>
      </div>
    </div>
  </body></html>
  `);
});

app.post("/nova-equipe", autenticar, (req, res) => {
  const { nome, capitao, telefone } = req.body;
  if (!nome || !capitao || !telefone) return res.redirect("/nova-equipe");

  listaEquipes.push({ nome, capitao, telefone });
  res.redirect("/equipes");
});

app.get("/equipes", autenticar, (req, res) => {
  let linhas = listaEquipes.length === 0
    ? `<tr><td colspan="3">Nenhuma equipe cadastrada</td></tr>`
    : listaEquipes.map(e =>
        `<tr>
          <td>${e.nome}</td>
          <td>${e.capitao}</td>
          <td>${e.telefone}</td>
        </tr>`
      ).join("");

  res.send(`
  <!doctype html><html><head>${cssGlobal}</head>
  <body>
    <div class="container">
      <div class="card">
        <table>
          <tr>
            <th>Equipe</th>
            <th>Capitão</th>
            <th>Telefone</th>
          </tr>
          ${linhas}
        </table>
        <br>
        <a href="/">Voltar ao menu</a>
      </div>
    </div>
  </body></html>
  `);
});

/* CADASTRO DE JOGADOR — CORRIGIDO ✅ */
app.get("/novo-jogador", autenticar, (req, res) => {

  /* BLOQUEIA CASO NÃO TENHA EQUIPES */
  if (listaEquipes.length === 0) {
    return res.send(`
    <!doctype html><html><head>${cssGlobal}</head>
    <body>
      <div class="container">
        <div class="card">
          <h3>Nenhuma equipe cadastrada</h3>
          <p>É necessário cadastrar uma equipe antes de cadastrar jogadores.</p>
          <a href="/nova-equipe">Cadastrar Equipe</a> |
          <a href="/">Voltar ao Menu</a>
        </div>
      </div>
    </body></html>
    `);
  }

  const options = listaEquipes
    .map(e => `<option value="${e.nome}">${e.nome}</option>`)
    .join("");

  res.send(`
  <!doctype html><html><head>${cssGlobal}</head>
  <body>
    <div class="container">
      <div class="card">
        <form method="POST">
          <label>Nome do jogador</label>
          <input name="nome" required>

          <label>Nickname</label>
          <input name="nick" required>

          <label>Função</label>
          <select name="funcao" required>
            <option>Top</option>
            <option>Jungle</option>
            <option>Mid</option>
            <option>Atirador</option>
            <option>Suporte</option>
          </select>

          <label>Elo</label>
          <input name="elo" required>

          <label>Gênero</label>
          <input name="genero" required>

          <label>Equipe</label>
          <select name="equipe" required>
            <option value="" disabled selected>Selecione uma equipe</option>
            ${options}
          </select>

          <button>Cadastrar</button>
        </form>
      </div>
    </div>
  </body></html>
  `);
});

app.post("/novo-jogador", autenticar, (req, res) => {
  const { nome, nick, funcao, elo, genero, equipe } = req.body;

  if (!nome || !nick || !funcao || !elo || !genero || !equipe) {
    return res.redirect("/novo-jogador");
  }

  listaJogadores.push({ nome, nick, funcao, elo, genero, equipe });
  res.redirect("/jogadores");
});

/* LISTAGEM DE JOGADORES AGRUPADOS POR EQUIPE */
app.get("/jogadores", autenticar, (req, res) => {
  let conteudo = "";

  listaEquipes.forEach(eq => {
    conteudo += `<h3>${eq.nome}</h3><ul>`;
    const jogadoresEquipe = listaJogadores.filter(j => j.equipe === eq.nome);

    if (jogadoresEquipe.length === 0) {
      conteudo += `<li>Nenhum jogador nesta equipe</li>`;
    } else {
      jogadoresEquipe.forEach(j => {
        conteudo += `<li>${j.nome} (${j.nick}) - ${j.funcao} - ${j.elo}</li>`;
      });
    }
    conteudo += "</ul>";
  });

  res.send(`
  <!doctype html><html><head>${cssGlobal}</head>
  <body>
    <div class="container">
      <div class="card">
        ${conteudo}
        <br>
        <a href="/">Voltar ao menu</a>
      </div>
    </div>
  </body></html>
  `);
});

/* SERVIDOR */
app.listen(porta, () => {
  console.log("Servidor rodando em http://localhost:" + porta);
});
