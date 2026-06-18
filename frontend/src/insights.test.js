import { describe, it, expect } from "vitest";
import { agregarPorCategoria, calcularStreak, calcularResumoSemanal } from "./insights";

const HOJE = new Date(2026, 5, 18); // 18 de junho de 2026 (mesma "hoje" do app)

describe("agregarPorCategoria", () => {
  it("soma os valores por categoria e ordena do maior pro menor", () => {
    const transacoes = [
      { categoria_id: "a", valor: "10.00" },
      { categoria_id: "b", valor: "50.00" },
      { categoria_id: "a", valor: "5.00" },
    ];
    const categorias = [
      { id: "a", nome: "Lazer" },
      { id: "b", nome: "Mercado" },
    ];
    const resultado = agregarPorCategoria(transacoes, categorias);

    expect(resultado).toEqual([
      { categoriaId: "b", nome: "Mercado", total: 50 },
      { categoriaId: "a", nome: "Lazer", total: 15 },
    ]);
  });
});

describe("calcularStreak", () => {
  it("conta dias consecutivos com registro, terminando hoje", () => {
    const humores = [
      { data: "2026-06-18", categoria_humor: "bom" },
      { data: "2026-06-17", categoria_humor: "neutro" },
      { data: "2026-06-16", categoria_humor: "otimo" },
      { data: "2026-06-14", categoria_humor: "ruim" }, // quebra a sequência (faltou dia 15)
    ];
    const { diasConsecutivos } = calcularStreak(humores, HOJE);
    expect(diasConsecutivos).toBe(3);
  });

  it("retorna 0 quando hoje ainda não tem registro", () => {
    const humores = [{ data: "2026-06-17", categoria_humor: "bom" }];
    const { diasConsecutivos } = calcularStreak(humores, HOJE);
    expect(diasConsecutivos).toBe(0);
  });

  it("monta a fita dos últimos 7 dias marcando corretamente quem tem registro", () => {
    const humores = [{ data: "2026-06-18", categoria_humor: "otimo" }];
    const { ultimosSete } = calcularStreak(humores, HOJE);

    expect(ultimosSete).toHaveLength(7);
    expect(ultimosSete[6]).toEqual({ chave: "2026-06-18", registrado: true, cor: "#5f7a68" });
    expect(ultimosSete[0].registrado).toBe(false);
  });
});

describe("calcularResumoSemanal", () => {
  it("compara o total gasto dos últimos 7 dias com os 7 dias anteriores", () => {
    const transacoes = [
      { data_hora: "2026-06-18T12:00:00Z", valor: "100.00" }, // semana atual
      { data_hora: "2026-06-15T12:00:00Z", valor: "50.00" }, // semana atual
      { data_hora: "2026-06-10T12:00:00Z", valor: "60.00" }, // semana anterior
    ];
    const { totalAtual, totalAnterior, deltaPercentual } = calcularResumoSemanal(transacoes, [], HOJE);

    expect(totalAtual).toBe(150);
    expect(totalAnterior).toBe(60);
    expect(deltaPercentual).toBeCloseTo(150, 0); // (150-60)/60 * 100 = 150%
  });

  it("calcula o humor médio de cada semana", () => {
    const humores = [
      { data: "2026-06-18", categoria_humor: "otimo" },
      { data: "2026-06-17", categoria_humor: "otimo" },
      { data: "2026-06-10", categoria_humor: "pessimo" },
    ];
    const { humorAtual, humorAnterior } = calcularResumoSemanal([], humores, HOJE);

    expect(humorAtual.label).toBe("Ótimo");
    expect(humorAnterior.label).toBe("Péssimo");
  });

  it("retorna humor nulo quando não há registros na semana", () => {
    const { humorAtual } = calcularResumoSemanal([], [], HOJE);
    expect(humorAtual).toBeNull();
  });
});
