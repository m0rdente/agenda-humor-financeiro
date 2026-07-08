# Agenda de Humor e Gastos

API que registra seu humor e seus gastos diários e analisa se existe correlação
entre os dois — humor baixo leva você a gastar mais ou menos? E humor alto?

Construído com FastAPI assíncrono + PostgreSQL + Alembic, pensado como projeto
de portfólio com foco em modelagem de dados, segurança e testes automatizados.

## Por que esse projeto existe

A pergunta é simples: humor baixo leva a gastar mais, ou menos?
E humor alto? A maioria das ferramentas de finanças pessoais trata
gasto como evento puramente racional — categoria, valor, data — e
ignora o estado emocional de quem gastou. Eu queria um sistema que
registrasse os dois lados e deixasse a correlação aparecer nos dados,
em vez de assumir a resposta de antemão.

A decisão de modelagem que sustenta essa pergunta: apenas despesas
variáveis pontuais entram na correlação com humor — despesas fixas
ficam de fora. Gasto fixo (aluguel, assinatura) não é decisão do
momento, então misturá-lo à análise diluiria o sinal que eu queria
enxergar. Foi uma escolha deliberada de recorte, não uma omissão.

## Onde deixei em aberto

O endpoint `POST /orcamentos/{id}/verificar-alerta` foi construído
para ser chamado por um job agendado (cron) depois de cada transação
nova, ou periodicamente — mas o agendamento em si não está
implementado no projeto. É uma decisão consciente de escopo: a lógica
de "quando alertar" (aviso no percentual configurado, estouro nos
100%, nunca duplicar o mesmo alerta no mesmo mês) está pronta e
testada; o *disparo automático* dessa lógica dependeria de
infraestrutura (Celery, cron do sistema, scheduler de cloud) que
decidi não adicionar neste momento, para manter o projeto focado no
que ele se propõe a provar: que o cruzamento humor×gasto é modelável
e testável de ponta a ponta.

Se o SMTP não estiver configurado, o envio de e-mail também é
simulado via log em vez de falhar — outra decisão de manter o sistema
funcional mesmo com peças de infraestrutura externa ausentes.

## O que o sistema resolve, na prática

- Orçamento mensal com alerta automático por e-mail quando o
  ritmo de gasto ultrapassa a média em dias de humor baixo
  registrado — não é um alerta de limite fixo, é um alerta
  correlacional.
- Calendário de gastos por dia, sobreposto ao histórico de humor,
  pra visualização de padrão ao longo do tempo.
- Exportação CSV pra quem quiser analisar fora do sistema (Excel,
  Python, o que for).

## Stack

- **FastAPI** (assíncrono) + **Uvicorn**
- **SQLAlchemy 2.0** (estilo `Mapped`/`mapped_column`, engine assíncrono via `asyncpg`)
- **PostgreSQL**
- **Alembic** para migrations (configurado para autogenerate assíncrono)
- **JWT** (access + refresh token) com `python-jose`
- **bcrypt** via `passlib` para hash de senha
- **pytest** + **pytest-asyncio** + **httpx** para testes de ponta a ponta

## Estrutura do projeto

```
app/
  main.py            # instancia o FastAPI e registra os routers
  config.py          # configurações lidas do .env
  database.py        # engine assíncrono, sessão, Base declarativa
  models/            # modelos SQLAlchemy (um por entidade do ERD)
  schemas/            # schemas Pydantic (entrada/saída da API)
  routers/            # endpoints, um arquivo por recurso
  core/
    security.py       # hash de senha, criação/validação de JWT
    deps.py            # dependency get_current_user
  services/
    correlacao.py      # lógica de correlação humor x gasto
    orcamento.py        # cálculo de gasto mensal e regra de alerta
    email.py             # envio de alerta por e-mail (SMTP)
alembic/                # migrations
tests/                  # suíte pytest (banco de teste isolado)
demo_fluxo_completo.py  # script manual que exercita a API de ponta a ponta
frontend/               # SPA React (Vite) que consome essa API
  src/
    api.js               # camada de integração com a API (fetch puro, sem React)
    context/AuthContext.jsx
    pages/               # LoginPage, DashboardPage
    components/          # MoodLogger, TransactionForm/List, BudgetGauge, CorrelationChart
    moodConfig.js        # paleta e pesos das 5 categorias de humor
  validate_api.mjs       # valida src/api.js contra o backend real (fora do pytest)
```

## Modelo de dados

8 tabelas: `usuarios`, `categorias` (sistema + customizadas por usuário),
`receitas`, `despesas_fixas`, `transacoes` (despesas variáveis pontuais —
é o que entra na correlação com o humor), `humor_registros` (humor por
dia + período do dia: manhã/tarde/noite), `orcamentos` (limite mensal +
percentual de aviso configurável) e `alertas_enviados` (histórico, evita
duplicar alertas no mesmo mês).

O ponto-chave do modelo: `transacoes.data_hora` guarda timestamp completo
(não só a data), o que permite mapear cada gasto ao período do dia
correspondente e cruzá-lo com o registro de humor daquele mesmo período.

## Como rodar localmente

### 1. Pré-requisitos
- Python 3.11+
- PostgreSQL rodando localmente (ou em container)

### 2. Setup

```bash
python -m venv venv
source venv/bin/activate  # no Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
# edite o .env com a URL real do seu banco e gere um SECRET_KEY novo:
python -c "import secrets; print(secrets.token_hex(32))"
```

### 3. Criar o banco e aplicar as migrations

```bash
createdb agenda_humor   # ou crie pelo psql/pgAdmin
alembic upgrade head
```

### 4. Rodar a API

```bash
uvicorn app.main:app --reload
```

Documentação interativa em `http://localhost:8000/docs`.

### 5. Rodar os testes

Os testes usam um banco **separado** (`agenda_humor_test`) — nunca o de
desenvolvimento. Ajuste a `TEST_DATABASE_URL` em `tests/conftest.py` se
necessário, crie o banco (`createdb agenda_humor_test`) e rode:

```bash
pytest -v
```

16 testes cobrindo autenticação, transações, humor (incluindo a regra de
não duplicar registro no mesmo dia/período), orçamento/alertas e a
correlação humor x gasto.

### 6. Ver o fluxo completo rodando (demo manual)

```bash
python demo_fluxo_completo.py
```

Esse script roda contra o banco do `.env` (não o de teste) e imprime cada
passo: cadastro, login, categoria, transações, humor, correlação, orçamento
e alerta.

## Frontend (React + Vite)

Interface completa: login/cadastro, registro de humor por período do dia,
lançamento de gastos, status do orçamento mensal e o gráfico de correlação
humor x gasto (cor do ponto = humor, tamanho do ponto = valor gasto).

```bash
cd frontend
npm install
cp .env.example .env   # ajuste VITE_API_URL se a API não estiver em localhost:8000
npm run dev
```

Acesse `http://localhost:5173` — com o backend rodando em `http://localhost:8000`.

### Testes do frontend

```bash
npm test          # 14 testes (Vitest + Testing Library): renderização e interação real
node validate_api.mjs  # valida a camada de integração (src/api.js) contra o backend real
```

### Stack do frontend

React 19 + Vite, React Router, Recharts (gráfico de correlação). Sem
Redux/Context library externa — só `AuthContext` próprio guardando o JWT em
`localStorage`. Estilo com CSS puro (tokens de cor/tipografia em
`src/index.css`), sem framework de UI.

## Decisões de segurança

- Senhas com hash **bcrypt** (nunca texto puro ou hash simples).
- **JWT** de curta duração (access token) + refresh token separado.
- Toda validação de entrada via **Pydantic** (tipos, tamanhos, `EmailStr`).
- Acesso ao banco exclusivamente via **ORM** (SQLAlchemy) — nenhuma query
  com string concatenada, elimina SQL injection por construção.
- Toda rota de dados sensíveis exige `get_current_user`; toda consulta já
  filtra por `usuario_id`, então um usuário nunca acessa dado de outro
  (testado explicitamente em `test_remover_transacao_de_outro_usuario_da_404`).
- Erros de login retornam mensagem genérica ("e-mail ou senha inválidos"),
  sem revelar se o e-mail existe na base.
- `.env` nunca commitado (`.gitignore`); `.env.example` documenta as
  variáveis sem expor segredos reais.

## Alertas (e-mail)

`app/services/email.py` envia via SMTP assíncrono — funciona com qualquer
provedor com tier gratuito (Brevo, Resend) ou Gmail com senha de app. Sem
credenciais configuradas no `.env`, o envio é simulado (log no console) em
vez de falhar — útil em desenvolvimento.

O endpoint `POST /orcamentos/{id}/verificar-alerta` foi pensado para ser
chamado por um job agendado (cron) após cada transação nova, ou
periodicamente. Ele decide se deve alertar (aviso no percentual configurado
ou estouro nos 100%) e nunca duplica o mesmo tipo de alerta no mesmo mês.
