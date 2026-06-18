import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import LoginPage from "./LoginPage";

vi.mock("../api", () => ({
  login: vi.fn(),
  registrar: vi.fn(),
  ApiError: class ApiError extends Error {
    constructor(status, detail) {
      super(detail);
      this.status = status;
    }
  },
}));

import * as api from "../api";

function renderComProvedores() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <LoginPage />
      </AuthProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});

describe("LoginPage", () => {
  it("renderiza o formulário de entrada por padrão", () => {
    renderComProvedores();
    expect(screen.getByRole("heading", { name: /bem-vinda de volta/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/e-mail/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/senha/i)).toBeInTheDocument();
  });

  it("chama api.login com e-mail e senha ao submeter", async () => {
    api.login.mockResolvedValue({ access_token: "token-falso", refresh_token: "refresh-falso" });
    const usuario = userEvent.setup();
    renderComProvedores();

    await usuario.type(screen.getByLabelText(/e-mail/i), "ana@example.com");
    await usuario.type(screen.getByLabelText(/senha/i), "senhaSegura123");
    await usuario.click(screen.getByRole("button", { name: /entrar/i }));

    await waitFor(() => {
      expect(api.login).toHaveBeenCalledWith("ana@example.com", "senhaSegura123");
    });
    expect(localStorage.getItem("token")).toBe("token-falso");
  });

  it("alterna para o modo de criação de conta e exige o campo nome", async () => {
    const usuario = userEvent.setup();
    renderComProvedores();

    await usuario.click(screen.getByText(/ainda não tem conta/i));

    expect(screen.getByRole("heading", { name: /criar sua conta/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/nome/i)).toBeInTheDocument();
  });

  it("exibe mensagem de erro quando o login falha", async () => {
    const { ApiError } = api;
    api.login.mockRejectedValue(new ApiError(401, "E-mail ou senha inválidos"));
    const usuario = userEvent.setup();
    renderComProvedores();

    await usuario.type(screen.getByLabelText(/e-mail/i), "ana@example.com");
    await usuario.type(screen.getByLabelText(/senha/i), "senhaErrada");
    await usuario.click(screen.getByRole("button", { name: /entrar/i }));

    expect(await screen.findByText(/e-mail ou senha inválidos/i)).toBeInTheDocument();
  });
});
