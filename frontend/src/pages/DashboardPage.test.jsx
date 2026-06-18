import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import DashboardPage from "./DashboardPage";

vi.mock("../api", () => ({
  listarCategorias: vi.fn(),
  criarCategoria: vi.fn(),
  removerCategoria: vi.fn(),
  listarTransacoes: vi.fn(),
  criarTransacao: vi.fn(),
  removerTransacao: vi.fn(),
  listarHumor: vi.fn(),
  registrarHumor: vi.fn(),
  listarOrcamentos: vi.fn(),
  criarOrcamento: vi.fn(),
  statusOrcamento: vi.fn(),
  verificarAlerta: vi.fn(),
  correlacaoHumorGasto: vi.fn(),
}));

import * as api from "../api";

const CATEGORIA = { id: "cat-1", usuario_id: "u1", nome: "Delivery", tipo: "despesa" };
const TRANSACAO = {
  id: "t1",
  categoria_id: "cat-1",
  data_hora: "2026-06-17T20:00:00",
  descricao: "Pizza",
  valor: "55.00",
  forma_pagamento: "pix",
};
const ORCAMENTO = { id: "o1", mes_ano: `${new Date().toISOString().slice(0, 7)}-01`, valor_limite: "300.00", percentual_alerta: 80 };
const STATUS_ORCAMENTO = {
  orcamento: ORCAMENTO,
  total_gasto: "55.00",
  percentual_consumido: 18.3,
  status: "dentro_do_limite",
};
const CORRELACAO = {
  pontos: [{ data: "2026-06-17", periodo: "noite", humor: "bom", peso_humor: 4, gasto: 55 }],
  correlacao: null,
  interpretacao: "Dados insuficientes para calcular correlação (mínimo 2 registros de humor no período).",
};
const HUMOR = { id: "h1", data: "2026-06-17", periodo: "noite", categoria_humor: "bom", nota_opcional: null };

function configurarMocksPadrao() {
  api.listarCategorias.mockResolvedValue([CATEGORIA]);
  api.listarTransacoes.mockResolvedValue([TRANSACAO]);
  api.listarHumor.mockResolvedValue([HUMOR]);
  api.correlacaoHumorGasto.mockResolvedValue(CORRELACAO);
  api.listarOrcamentos.mockResolvedValue([ORCAMENTO]);
  api.statusOrcamento.mockResolvedValue(STATUS_ORCAMENTO);
  api.registrarHumor.mockResolvedValue({});
  api.removerCategoria.mockResolvedValue();
  api.verificarAlerta.mockResolvedValue({ alerta_disparado: false });
}

function renderDashboard() {
  localStorage.setItem("token", "token-falso");
  localStorage.setItem("email", "ana@example.com");
  return render(
    <MemoryRouter>
      <AuthProvider>
        <DashboardPage />
      </AuthProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  configurarMocksPadrao();
});

describe("DashboardPage", () => {
  it("carrega e exibe os dados do usuário: humor, transações e orçamento", async () => {
    renderDashboard();

    expect(await screen.findByText("Pizza")).toBeInTheDocument();
    expect(screen.getByText(/como você está agora/i)).toBeInTheDocument();
    expect(screen.getByText(/dentro do limite/i)).toBeInTheDocument();
    expect(screen.getByText("ana@example.com")).toBeInTheDocument();
  });

  it("registra humor ao clicar em um botão e atualiza a correlação", async () => {
    const usuario = userEvent.setup();
    renderDashboard();

    await screen.findByText("Pizza");
    await usuario.click(screen.getByText("Ótimo"));

    await waitFor(() => {
      expect(api.registrarHumor).toHaveBeenCalledWith(
        "token-falso",
        expect.objectContaining({ periodo: expect.any(String), categoria_humor: "otimo" })
      );
    });
    // a correlação é recarregada após registrar humor
    expect(api.correlacaoHumorGasto).toHaveBeenCalledTimes(2);
  });

  it("lança uma transação nova e ela aparece na lista", async () => {
    const usuario = userEvent.setup();
    api.criarTransacao.mockResolvedValue({});
    renderDashboard();

    await screen.findByText("Pizza");

    const novaListaDeTransacoes = [
      TRANSACAO,
      { ...TRANSACAO, id: "t2", descricao: "Cinema", valor: "40.00" },
    ];
    api.listarTransacoes.mockResolvedValue(novaListaDeTransacoes);

    await usuario.type(screen.getByPlaceholderText(/almoço, uber/i), "Cinema");
    await usuario.type(screen.getByLabelText(/valor/i), "40");
    await usuario.click(screen.getByRole("button", { name: /lançar gasto/i }));

    await waitFor(() => {
      expect(api.criarTransacao).toHaveBeenCalledWith(
        "token-falso",
        expect.objectContaining({ categoria_id: "cat-1", descricao: "Cinema", valor: "40" })
      );
    });
    expect(await screen.findByText("Cinema")).toBeInTheDocument();
  });

  it("oferece o formulário de criação de orçamento quando ainda não existe um para o mês", async () => {
    api.listarOrcamentos.mockResolvedValue([]);
    renderDashboard();

    expect(await screen.findByText(/ainda não definiu um limite/i)).toBeInTheDocument();
  });
});
