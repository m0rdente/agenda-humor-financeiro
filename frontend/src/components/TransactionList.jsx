const formatadorMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const formatadorData = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export default function TransactionList({ transacoes, categorias, onRemover }) {
  const nomeCategoria = (id) => categorias.find((c) => c.id === id)?.nome ?? "—";

  if (transacoes.length === 0) {
    return (
      <div className="card">
        <div className="card-header">
          <h3>Gastos recentes</h3>
        </div>
        <p className="estado-vazio">Nenhum gasto lançado ainda. Comece pelo formulário ao lado.</p>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <h3>Gastos recentes</h3>
      </div>
      <ul className="lista-transacoes">
        {transacoes.slice(0, 8).map((t) => (
          <li key={t.id}>
            <div>
              <strong>{t.descricao}</strong>
              <span className="meta">
                {nomeCategoria(t.categoria_id)} · {formatadorData.format(new Date(t.data_hora))}
              </span>
            </div>
            <div className="lista-transacoes-direita">
              <span className="mono valor">{formatadorMoeda.format(Number(t.valor))}</span>
              <button
                type="button"
                className="botao-remover"
                title="Remover"
                onClick={() => onRemover(t.id)}
              >
                ×
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
