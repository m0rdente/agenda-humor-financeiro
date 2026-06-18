import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import MoodLogger from "./MoodLogger";

describe("MoodLogger", () => {
  it("renderiza os 5 botões de humor e os 3 períodos", () => {
    render(<MoodLogger onRegistrar={vi.fn()} />);

    for (const rotulo of ["Péssimo", "Ruim", "Neutro", "Bom", "Ótimo"]) {
      expect(screen.getByText(rotulo)).toBeInTheDocument();
    }
    for (const periodo of ["Manhã", "Tarde", "Noite"]) {
      expect(screen.getByText(periodo)).toBeInTheDocument();
    }
  });

  it("chama onRegistrar com o período selecionado e a categoria clicada", async () => {
    const onRegistrar = vi.fn().mockResolvedValue();
    const usuario = userEvent.setup();
    render(<MoodLogger onRegistrar={onRegistrar} />);

    await usuario.click(screen.getByText("Tarde"));
    await usuario.click(screen.getByText("Ótimo"));

    expect(onRegistrar).toHaveBeenCalledWith({ periodo: "tarde", categoria_humor: "otimo" });
  });

  it("mostra confirmação visual após registrar", async () => {
    const onRegistrar = vi.fn().mockResolvedValue();
    const usuario = userEvent.setup();
    render(<MoodLogger onRegistrar={onRegistrar} />);

    await usuario.click(screen.getByText("Bom"));

    expect(await screen.findByText("registrado")).toBeInTheDocument();
  });

  it("mostra mensagem amigável quando o humor daquele período já foi registrado (409)", async () => {
    const erro409 = new Error("conflito");
    erro409.status = 409;
    const onRegistrar = vi.fn().mockRejectedValue(erro409);
    const usuario = userEvent.setup();
    render(<MoodLogger onRegistrar={onRegistrar} />);

    await usuario.click(screen.getByText("Neutro"));

    expect(
      await screen.findByText(/já registrou seu humor para esse período hoje/i)
    ).toBeInTheDocument();
  });
});
