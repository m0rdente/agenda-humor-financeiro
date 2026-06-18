import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import AgendaPage from "./AgendaPage";

vi.mock("../api", () => ({
  listarTransacoes: vi.fn(),
  listarHumor: vi.fn(),
  listarCategorias: vi.fn(),
}));

import * as api from "../api";

const CATEGORIA = { id: "cat-1", nome: "Lazer", tipo: "despesa" };
const TRANSACAO = {
  id: "t1",
  categoria_id: "cat-1",
  data_hora: "2026-06-10T15:00:00Z",
  descricao: "Cinema",
  valor: "89.00",
  forma_pagamento: null,
};
const HUMOR = { id: "h1", data: "2026-06-10", periodo: "tarde", categoria_humor: "bom", nota_opcional: null };

function renderAgenda() {
  localStorage.setItem("token", "token-falso");
  localStorage.setItem("email", "ana@example.com");
  return render(
    <MemoryRouter initialEntries={["/agenda"]}>
      <AuthProvider>
        <AgendaPage />
      </AuthProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  api.listarTransacoes.mockResolvedValue([TRANSACAO]);
  api.listarHumor.mockResolvedValue([HUMOR]);
  api.listarCategorias.mockResolvedValue([CATEGORIA]);
});

describe("AgendaPage", () => {
  it("mostra o total gasto no dia correto do calendário", async () => {
    renderAgenda();
    expect(await screen.findByText("R$ 89")).toBeInTheDocument();
  });

  it("mostra os detalhes do dia (humor e transação) ao clicar nele", async () => {
    const usuario = userEvent.setup();
    renderAgenda();

    const celulaDoDia = await screen.findByText("R$ 89");
    await usuario.click(celulaDoDia.closest("button"));

    expect(await screen.findByText("Cinema")).toBeInTheDocument();
    expect(screen.getByText(/tarde: bom/i)).toBeInTheDocument();
  });

  it("pede o mês certo à API ao trocar de mês", async () => {
    const usuario = userEvent.setup();
    renderAgenda();
    await screen.findByText("R$ 89");

    await usuario.click(screen.getByLabelText(/próximo mês/i));

    expect(api.listarTransacoes).toHaveBeenLastCalledWith(
      "token-falso",
      expect.objectContaining({ dataInicio: "2026-07-01" })
    );
  });
});
