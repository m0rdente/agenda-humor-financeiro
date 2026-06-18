import { describe, it, expect } from "vitest";
import { gerarCSVTransacoes, gerarCSVHumor } from "./csvExport";

const CATEGORIA = { id: "cat-1", nome: "Delivery", tipo: "despesa" };

describe("gerarCSVTransacoes", () => {
  it("gera cabeçalho e uma linha por transação, com o nome da categoria resolvido", () => {
    const transacoes = [
      {
        data_hora: "2026-06-10T20:30:00Z",
        categoria_id: "cat-1",
        descricao: "Pizza",
        valor: "45.90",
        forma_pagamento: "pix",
      },
    ];
    const csv = gerarCSVTransacoes(transacoes, [CATEGORIA]);
    const linhas = csv.split("\r\n");

    expect(linhas[0]).toBe("Data;Hora;Categoria;Descrição;Valor (R$);Forma de pagamento");
    expect(linhas[1]).toContain("Delivery");
    expect(linhas[1]).toContain("Pizza");
    expect(linhas[1]).toContain("45,90");
    expect(linhas[1]).toContain("pix");
  });

  it("escapa campos com ponto e vírgula ou aspas", () => {
    const transacoes = [
      {
        data_hora: "2026-06-10T20:30:00Z",
        categoria_id: "cat-1",
        descricao: 'Presente; com "aspas"',
        valor: "10.00",
        forma_pagamento: null,
      },
    ];
    const csv = gerarCSVTransacoes(transacoes, [CATEGORIA]);
    expect(csv).toContain('"Presente; com ""aspas"""');
  });
});

describe("gerarCSVHumor", () => {
  it("gera cabeçalho e traduz período/humor para texto legível", () => {
    const humores = [{ data: "2026-06-10", periodo: "manha", categoria_humor: "otimo", nota_opcional: null }];
    const csv = gerarCSVHumor(humores);
    const linhas = csv.split("\r\n");

    expect(linhas[0]).toBe("Data;Período;Humor;Nota");
    expect(linhas[1]).toContain("Manhã");
    expect(linhas[1]).toContain("Ótimo");
  });
});
