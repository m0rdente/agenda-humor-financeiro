// Roda com: node validate_api.mjs
// Valida que as funções de src/api.js falam corretamente com o backend real,
// antes de qualquer componente React depender delas.
process.env.VITE_API_URL = "http://localhost:8000";

import * as api from "./src/api.js";

const email = `frontend.teste.${Date.now()}@example.com`;
const senha = "senhaSegura123";

async function main() {
  console.log("registrar:", (await api.registrar("Frontend Teste", email, senha)).email);

  const { access_token: token } = await api.login(email, senha);
  console.log("login: token recebido?", Boolean(token));

  const categoria = await api.criarCategoria(token, "Café", "despesa");
  console.log("categoria criada:", categoria.nome);

  const categorias = await api.listarCategorias(token, "despesa");
  console.log("categorias (despesa):", categorias.map((c) => c.nome));

  const categoriaSemUso = await api.criarCategoria(token, "Sem uso", "despesa");
  await api.removerCategoria(token, categoriaSemUso.id);
  console.log("categoria sem uso removida: ok");

  const hoje = new Date().toISOString().slice(0, 10);
  await api.criarTransacao(token, {
    categoria_id: categoria.id,
    data_hora: `${hoje}T20:00:00`,
    descricao: "Café da tarde",
    valor: "12.50",
    forma_pagamento: "pix",
  });
  console.log("transação criada: ok");

  try {
    await api.removerCategoria(token, categoria.id); // essa já tem transação
    console.log("ERRO: deveria ter lançado ApiError (categoria em uso)");
    process.exit(1);
  } catch (e) {
    console.log("remoção de categoria em uso bloqueada corretamente:", e.status, e.message);
  }

  const transacoes = await api.listarTransacoes(token);
  console.log("transações listadas:", transacoes.length);

  await api.registrarHumor(token, { data: hoje, periodo: "noite", categoria_humor: "bom" });
  console.log("humor registrado: ok");

  const humores = await api.listarHumor(token);
  console.log("humores listados:", humores.length);

  const correlacao = await api.correlacaoHumorGasto(token);
  console.log("correlação:", correlacao);

  const mesAtual = `${hoje.slice(0, 7)}-01`;
  const orcamento = await api.criarOrcamento(token, {
    mes_ano: mesAtual,
    valor_limite: "100.00",
    percentual_alerta: 80,
  });
  console.log("orçamento criado:", orcamento.id);

  const status = await api.statusOrcamento(token, orcamento.id);
  console.log("status do orçamento:", status);

  const listaOrcamentos = await api.listarOrcamentos(token);
  console.log(
    "orçamentos listados:",
    listaOrcamentos.map((o) => o.mes_ano)
  );

  const alerta = await api.verificarAlerta(token, orcamento.id);
  console.log("verificação de alerta:", alerta);

  // erro esperado: senha errada
  try {
    await api.login(email, "senhaErrada");
    console.log("ERRO: deveria ter lançado ApiError");
    process.exit(1);
  } catch (e) {
    console.log("login com senha errada rejeitado corretamente:", e.status, e.message);
  }

  console.log("\nTODAS AS VALIDAÇÕES DA CAMADA API.JS PASSARAM");
}

main().catch((e) => {
  console.error("FALHOU:", e);
  process.exit(1);
});
