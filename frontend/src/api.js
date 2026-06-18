const BASE_URL = import.meta.env?.VITE_API_URL || "http://localhost:8000";

class ApiError extends Error {
  constructor(status, detail) {
    super(formatarDetalheErro(detail) || `Erro na requisição (${status})`);
    this.status = status;
  }
}

function formatarDetalheErro(detail) {
  if (!detail) return null;
  if (typeof detail === "string") return detail;
  // erro de validação do FastAPI/Pydantic: lista de objetos { loc, msg, type }
  if (Array.isArray(detail)) {
    return detail.map((d) => d.msg || JSON.stringify(d)).join("; ");
  }
  return JSON.stringify(detail);
}

async function request(path, { method = "GET", token, body, params } = {}) {
  let url = `${BASE_URL}${path}`;
  if (params) {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null)
    );
    const queryString = query.toString();
    if (queryString) url += `?${queryString}`;
  }

  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const resposta = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (resposta.status === 204) return null;

  const dados = await resposta.json().catch(() => null);

  if (!resposta.ok) {
    throw new ApiError(resposta.status, dados?.detail);
  }
  return dados;
}

// --- Autenticação ---
export const registrar = (nome, email, senha) =>
  request("/auth/registrar", { method: "POST", body: { nome, email, senha } });

export const login = (email, senha) =>
  request("/auth/login", { method: "POST", body: { email, senha } });

// --- Categorias ---
export const listarCategorias = (token, tipo) =>
  request("/categorias", { token, params: { tipo } });

export const criarCategoria = (token, nome, tipo) =>
  request("/categorias", { method: "POST", token, body: { nome, tipo } });

export const removerCategoria = (token, id) =>
  request(`/categorias/${id}`, { method: "DELETE", token });

// --- Transações ---
export const listarTransacoes = (token, { dataInicio, dataFim } = {}) =>
  request("/transacoes", { token, params: { data_inicio: dataInicio, data_fim: dataFim } });

export const criarTransacao = (token, dados) =>
  request("/transacoes", { method: "POST", token, body: dados });

export const removerTransacao = (token, id) =>
  request(`/transacoes/${id}`, { method: "DELETE", token });

// --- Humor ---
export const listarHumor = (token, { dataInicio, dataFim } = {}) =>
  request("/humor", { token, params: { data_inicio: dataInicio, data_fim: dataFim } });

export const registrarHumor = (token, dados) =>
  request("/humor", { method: "POST", token, body: dados });

// --- Orçamento ---
export const listarOrcamentos = (token) => request("/orcamentos", { token });

export const criarOrcamento = (token, dados) =>
  request("/orcamentos", { method: "POST", token, body: dados });

export const statusOrcamento = (token, orcamentoId) =>
  request(`/orcamentos/${orcamentoId}/status`, { token });

export const verificarAlerta = (token, orcamentoId) =>
  request(`/orcamentos/${orcamentoId}/verificar-alerta`, { method: "POST", token });

// --- Análise ---
export const correlacaoHumorGasto = (token, { dataInicio, dataFim } = {}) =>
  request("/analise/correlacao-humor-gasto", {
    token,
    params: { data_inicio: dataInicio, data_fim: dataFim },
  });

export { ApiError };
