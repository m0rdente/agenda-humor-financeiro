import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import BudgetGauge from "./BudgetGauge";

describe("BudgetGauge", () => {
  it("mostra o formulário de criação quando não há orçamento ainda", () => {
    render(<BudgetGauge statusOrcamento={null} onCriarOrcamento={vi.fn()} />);
    expect(screen.getByText(/ainda não definiu um limite/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /definir limite do mês/i })).toBeInTheDocument();
  });

  it("chama onCriarOrcamento com os valores do formulário", async () => {
    const onCriarOrcamento = vi.fn().mockResolvedValue();
    const usuario = userEvent.setup();
    render(<BudgetGauge statusOrcamento={null} onCriarOrcamento={onCriarOrcamento} />);

    await usuario.type(screen.getByLabelText(/limite mensal/i), "500");
    await usuario.click(screen.getByRole("button", { name: /definir limite do mês/i }));

    expect(onCriarOrcamento).toHaveBeenCalledWith({ valor_limite: "500", percentual_alerta: 80 });
  });

  it("mostra o status 'estourado' com a cor e o percentual corretos", () => {
    render(
      <BudgetGauge
        statusOrcamento={{
          orcamento: { id: "1", mes_ano: "2026-06-01", valor_limite: "100.00", percentual_alerta: 80 },
          total_gasto: "150.00",
          percentual_consumido: 150,
          status: "estourado",
        }}
        onCriarOrcamento={vi.fn()}
      />
    );

    expect(screen.getByText(/limite ultrapassado/i)).toBeInTheDocument();
    expect(screen.getByText("150%")).toBeInTheDocument();
  });
});
