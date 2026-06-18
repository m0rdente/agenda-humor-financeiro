import { calcularResumoSemanal } from "../insights";

const formatadorMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export default function WeekSummary({ transacoes, humores }) {
  const { totalAtual, totalAnterior, deltaPercentual, humorAtual, humorAnterior } = calcularResumoSemanal(
    transacoes,
    humores
  );

  const subiu = deltaPercentual !== null && deltaPercentual > 0;
  const corDelta = deltaPercentual === null ? "var(--ink-soft)" : subiu ? "var(--rose)" : "var(--sage)";

  return (
    <div className="card">
      <div className="card-header">
        <h3>Esta semana</h3>
      </div>

      <div className="semana-gasto">
        <span className="mono semana-valor">{formatadorMoeda.format(totalAtual)}</span>
        {deltaPercentual !== null && (
          <span className="semana-delta" style={{ color: corDelta }}>
            {subiu ? "▲" : "▼"} {Math.abs(deltaPercentual).toFixed(0)}% vs. semana passada
          </span>
        )}
      </div>
      <p className="meta semana-comparativo">
        Semana passada: {formatadorMoeda.format(totalAnterior)}
      </p>

      {(humorAtual || humorAnterior) && (
        <div className="semana-humor">
          <span>
            Humor médio:{" "}
            <strong style={{ color: humorAtual?.cor }}>{humorAtual?.label ?? "sem registro"}</strong>
          </span>
          <span className="meta">
            (semana passada: {humorAnterior?.label ?? "sem registro"})
          </span>
        </div>
      )}
    </div>
  );
}
