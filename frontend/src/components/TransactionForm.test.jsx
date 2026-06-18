import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import TransactionForm from "./TransactionForm";

const CATEGORIA = { id: "cat-123", nome: "Delivery", tipo: "despesa" };

describe("TransactionForm", () => {
  it("envia o categoria_id correto quando as categorias já estão carregadas", async () => {
    const onCriar = vi.fn().mockResolvedValue();
    const usuario = userEvent.setup();
    render(
      <TransactionForm categorias={[CATEGORIA]} onCriarCategoria={vi.fn()} onCriar={onCriar} />
    );

    await usuario.type(screen.getByPlaceholderText(/almoço, uber/i), "Uber");
    await usuario.type(screen.getByLabelText(/valor/i), "25");
    await usuario.click(screen.getByRole("button", { name: /lançar gasto/i }));

    expect(onCriar).toHaveBeenCalledWith(
      expect.objectContaining({ categoria_id: "cat-123", descricao: "Uber" })
    );
  });

  it("não envia categoria_id vazio quando a lista de categorias chega depois do primeiro render", async () => {
    const onCriar = vi.fn().mockResolvedValue();
    const usuario = userEvent.setup();

    // simula o momento em que o componente monta ANTES do fetch de categorias terminar
    const { rerender } = render(
      <TransactionForm categorias={[]} onCriarCategoria={vi.fn()} onCriar={onCriar} />
    );

    // agora as categorias chegam (efeito do fetch assíncrono terminando)
    rerender(
      <TransactionForm categorias={[CATEGORIA]} onCriarCategoria={vi.fn()} onCriar={onCriar} />
    );

    await usuario.type(screen.getByPlaceholderText(/almoço, uber/i), "Cinema");
    await usuario.type(screen.getByLabelText(/valor/i), "40");
    await usuario.click(screen.getByRole("button", { name: /lançar gasto/i }));

    expect(onCriar).toHaveBeenCalledWith(
      expect.objectContaining({ categoria_id: "cat-123" })
    );
  });
});
