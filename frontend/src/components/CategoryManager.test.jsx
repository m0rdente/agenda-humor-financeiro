import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import CategoryManager from "./CategoryManager";

const CATEGORIAS = [
  { id: "cat-1", nome: "Delivery", tipo: "despesa" },
  { id: "cat-2", nome: "Lazer", tipo: "despesa" },
];

describe("CategoryManager", () => {
  it("não renderiza nada quando não há categorias", () => {
    const { container } = render(<CategoryManager categorias={[]} onRemover={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("lista as categorias e remove ao clicar no x", async () => {
    const onRemover = vi.fn().mockResolvedValue();
    const usuario = userEvent.setup();
    render(<CategoryManager categorias={CATEGORIAS} onRemover={onRemover} />);

    expect(screen.getByText("Delivery")).toBeInTheDocument();
    expect(screen.getByText("Lazer")).toBeInTheDocument();

    await usuario.click(screen.getByTitle('Excluir "Delivery"'));

    expect(onRemover).toHaveBeenCalledWith("cat-1");
  });

  it("mostra mensagem amigável quando a categoria está em uso (409)", async () => {
    const erro409 = new Error("conflito");
    erro409.status = 409;
    const onRemover = vi.fn().mockRejectedValue(erro409);
    const usuario = userEvent.setup();
    render(<CategoryManager categorias={CATEGORIAS} onRemover={onRemover} />);

    await usuario.click(screen.getByTitle('Excluir "Delivery"'));

    expect(
      await screen.findByText(/delivery.*já tem gastos lançados/i)
    ).toBeInTheDocument();
  });
});
