import express from "express";
import cookieParser from "cookie-parser";
import session from "express-session";

const app = express();
const porta = 3000;

/*BASE DE DADOS EM MEMÓRIA*/
let listaJogadores = [];

/* CONFIGURAÇÕES*/
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(session({
  secret: 'chave-secreta-lol',
  resave: true,
  saveUninitialized: true,
  cookie: { maxAge: 1000 * 60 * 30 } // 30 minutos
}));

/*MIDDLEWARE DE AUTENTICAÇÃO*/
function autenticar(req, res, next) {
  if (req.session?.usuario?.logado) return next();

  res.send(`
    <!doctype html>
    <html>
      <head><meta charset="utf-8"><title>Acesso Negado</title></head>
      <body style="font-family:Arial;background:#f2eefc;padding:40px">
        <h2>Acesso negado</h2>
        <p>É necessário realizar login.</p>
        <a href="/login">Ir para login</a>
      </body>
    </html>
  `);
}

/*CSS*/
const cssGlobal = `
<style>
  :root {
    --amarelo: #f1c40f;
    --amarelo-escuro: #d4ac0d;
    --preto: #121212;
    --cinza: #1e1e1e;
    --fundo: #0f0f0f;
  }

  body {
    font-family: Arial, sans-serif;
    background: var(--fundo);
    margin: 0;
    padding: 20px;
    color: #f5f5f5;
  }

  .container {
    width: 90%;
    max-width: 1100px;
    margin: 20px auto;
  }

  .nav {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: linear-gradient(90deg, var(--preto), var(--cinza));
    border-left: 6px solid var(--amarelo);
    color: var(--amarelo);
    padding: 14px 16px;
    border-radius: 8px;
  }

  .nav a {
    color: var(--amarelo);
    text-decoration: none;
    margin-left: 12px;
    font-weight: 600;
  }

  .nav a:hover {
    color: var(--amarelo-escuro);
  }

  .titulo {
    color: var(--amarelo);
    text-align: center;
    margin: 18px 0;
  }

  .form-card, .card {
    background: var(--preto);
    padding: 18px;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.6);
    border: 1px solid var(--cinza);
  }

  label {
    display: block;
    margin-bottom: 6px;
    font-weight: 600;
    color: var(--amarelo);
  }

  input[type="text"],
  input[type="number"],
  input[type="date"],
  input[type="password"],
  select {
    width: 100%;
    padding: 10px;
    border: 1px solid #333;
    border-radius: 6px;
    background: #1c1c1c;
    color: #fff;
    box-sizing: border-box;
    margin-bottom: 12px;
  }

  input::placeholder {
    color: #aaa;
  }

  .btn {
    display: inline-block;
    padding: 10px 16px;
    border-radius: 6px;
    text-decoration: none;
    color: black;
    font-weight: 700;
  }

  .btn-roxo {
    background: var(--amarelo);
    border: none;
    cursor: pointer;
  }

  .btn-roxo:hover {
    background: var(--amarelo-escuro);
  }

  .btn-cinza {
    background: #333;
    color: var(--amarelo);
  }

  table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 14px;
    background: var(--preto);
    border-radius: 8px;
    overflow: hidden;
  }

  thead {
    background: var(--amarelo);
    color: black;
  }

  th, td {
    padding: 12px 10px;
    border-bottom: 1px solid #2c2c2c;
    font-size: 14px;
    text-align: left;
  }

  tr:hover {
    background: #1b1b1b;
  }

  .meta {
    color: #ccc;
    font-size: 13px;
    margin-top: 12px;
  }
</style>
`;


/*HOME*/
app.get("/", autenticar, (req, res) => {
  const ultimo = req.cookies?.ultimoAcesso || "Primeiro acesso";
  res.cookie("ultimoAcesso", new Date().toLocaleString(), { maxAge: 604800000 });

  res.send(`
    <!doctype html>
    <html>
      <head><meta charset="utf-8"><title>Início</title>${cssGlobal}</head>
      <body>
        <div class="container">
          <div class="nav">
            <div><strong>Sistema de Jogadores LOL</strong></div>
            <div>
              Olá, ${req.session.usuario.nome} |
              <a href="/novo-jogador">Cadastrar</a>
              <a href="/jogadores">Listar</a>
              <a href="/logout">Sair</a>
            </div>
          </div>

          <div class="card">
            <p><strong>Último acesso:</strong> ${ultimo}</p>
          </div>
        </div>
      </body>
    </html>
  `);
});

/*LOGIN*/
app.get("/login", (req, res) => {
  res.send(`
    <!doctype html>
    <html>
      <head><meta charset="utf-8"><title>Login</title>${cssGlobal}</head>
      <body>
        <div class="container">
          <div class="card">
            <form method="POST">
              <label>Usuário</label>
              <input type="text" name="nome" required>
              <label>Senha</label>
              <input type="password" name="senha" required>
              <button>Entrar</button>
            </form>
          </div>
        </div>
      </body>
    </html>
  `);
});

app.post("/login", (req, res) => {
  const { nome, senha } = req.body;
  if (!nome || !senha) return res.redirect("/login");

  req.session.usuario = { logado: true, nome };
  res.redirect("/");
});

app.get("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/login"));
});

/*CADASTRO DE JOGADOR*/
app.get("/novo-jogador", autenticar, (req, res) => {
  res.send(`
    <!doctype html>
    <html>
      <head><meta charset="utf-8"><title>Novo Jogador</title>${cssGlobal}</head>
      <body>
        <div class="container">
          <div class="nav">
            <div>Cadastrar Jogador</div>
            <div><a href="/">Início</a></div>
          </div>

          <div class="card">
            <form method="POST" action="/salvar-jogador">
              <label>Nome</label>
              <input type="text" name="nome" required>

              <label>Nick</label>
              <input type="text" name="nick" required>

              <label>Função</label>
              <select name="funcao" required>
                <option>Top</option>
                <option>Jungle</option>
                <option>Mid</option>
                <option>ADC</option>
                <option>Suporte</option>
              </select>

              <label>Elo</label>
              <input type="text" name="elo" required>

              <button>Cadastrar</button>
            </form>
          </div>
        </div>
      </body>
    </html>
  `);
});

app.post("/salvar-jogador", autenticar, (req, res) => {
  const { nome, nick, funcao, elo } = req.body;

  if (!nome || !nick || !funcao || !elo) return res.redirect("/novo-jogador");

  listaJogadores.push({ nome, nick, funcao, elo });
  res.redirect("/jogadores");
});

/*LISTAGEM*/
app.get("/jogadores", (req, res) => {
  let linhas = listaJogadores.length === 0
    ? `<tr><td colspan="4">Nenhum jogador cadastrado</td></tr>`
    : listaJogadores.map(j => `
        <tr>
          <td>${j.nome}</td>
          <td>${j.nick}</td>
          <td>${j.funcao}</td>
          <td>${j.elo}</td>
        </tr>`).join("");

  res.send(`
    <!doctype html>
    <html>
      <head><meta charset="utf-8"><title>Jogadores</title>${cssGlobal}</head>
      <body>
        <div class="container">
          <div class="nav">
            <div>Jogadores</div>
            <div><a href="/login">Login</a></div>
          </div>

          <div class="card">
            <table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Nick</th>
                  <th>Função</th>
                  <th>Elo</th>
                </tr>
              </thead>
              <tbody>${linhas}</tbody>
            </table>
          </div>
        </div>
      </body>
    </html>
  `);
});

/*SERVIDOR*/
app.listen(porta, () => {
  console.log(`Servidor rodando em http://localhost:${porta}`);
});
