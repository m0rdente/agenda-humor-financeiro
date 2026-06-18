import { useState } from "react";

const formatadorMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

function corPorStatus(status) {
  if (status === "estourado") return "var(--rose)";
  if (status === "proximo_do_limite") return "var(--amber)";
  return "var(--sage)";
}

function fundoPorStatus(status) {
  if (status === "estourado") return "var(--rose-bg)";
  if (status === "proximo_do_limite") return "var(--amber-bg)";
  return "var(--sage-bg)";
}

const TEXTO_STATUS = {
  dentro_do_limite: "Dentro do limite",
  proximo_do_limite: "Perto do limite",
  estourado: "Limite ultrapassado",
};

export default function BudgetGauge({ statusOrcamento, onCriarOrcamento }) {
  const [valorLimite, setValorLimite] = useState("");
  const [percentualAlerta, setPercentualAlerta] = useState(80);
  const [criando, setCriando] = useState(false);
  const [erro, setErro] = useState(null);

  if (!statusOrcamento) {
    return (
      <div className="card">
        <div className="card-header">
          <h3>Orçamento do mês</h3>
        </div>
        <p className="estado-vazio">Você ainda não definiu um limite para este mês.</p>
        <form
          className="orcamento-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setErro(null);
            setCriando(true);
            try {
              await onCriarOrcamento({ valor_limite: valorLimite, percentual_alerta: Number(percentualAlerta) });
              setValorLimite("");
            } catch (err) {
              setErro(err.message || "Não foi possível criar o orçamento.");
            } finally {
              setCriando(false);
            }
          }}
        >
          <label>
            Limite mensal (R$)
            <input
              type="number"
              step="0.01"
              min="1"
              value={valorLimite}
              onChange={(e) => setValorLimite(e.target.value)}
              required
            />
          </label>
          <label>
            Avisar em (%)
            <input
              type="number"
              min="1"
              max="100"
              value={percentualAlerta}
              onChange={(e) => setPercentualAlerta(e.target.value)}
              required
            />
          </label>
          {erro && <p className="erro-inline">{erro}</p>}
          <button className="botao-primario" type="submit" disabled={criando}>
            {criando ? "Criando…" : "Definir limite do mês"}
          </button>
        </form>
      </div>
    );
  }

  const { orcamento, total_gasto, percentual_consumido, status } = statusOrcamento;
  const percentualVisual = Math.min(percentual_consumido, 100);

  return (
    <div className="card">
      <div className="card-header">
        <h3>Orçamento do mês</h3>
        <span
          className="status-pill"
          style={{ color: corPorStatus(status), background: fundoPorStatus(status) }}
        >
          {TEXTO_STATUS[status]}
        </span>
      </div>

      <div className="gauge-trilho">
        <div
          className="gauge-preenchimento"
          style={{ width: `${percentualVisual}%`, background: corPorStatus(status) }}
        />
        <div
          className="gauge-marcador-aviso"
          title={`Aviso em ${orcamento.percentual_alerta}%`}
          style={{ left: `${orcamento.percentual_alerta}%` }}
        />
      </div>

      <div className="gauge-legenda">
        <span className="mono">{formatadorMoeda.format(Number(total_gasto))}</span>
        <span className="meta">de {formatadorMoeda.format(Number(orcamento.valor_limite))}</span>
        <span className="mono" style={{ marginLeft: "auto", color: corPorStatus(status) }}>
          {percentual_consumido.toFixed(0)}%
        </span>
      </div>
    </div>
  );
}
