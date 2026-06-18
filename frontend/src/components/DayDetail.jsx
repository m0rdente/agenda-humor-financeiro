import { HUMOR_CONFIG, PERIODOS } from "../moodConfig";

const formatadorMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const labelPeriodo = Object.fromEntries(PERIODOS.map((p) => [p.valor, p.label]));

function formatarDataLonga(chaveISO) {
  const [ano, mes, dia] = chaveISO.split("-").map(Number);
  return new Date(ano, mes - 1, dia).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });
}

export default function DayDetail({ diaSelecionado, transacoesDoDia, humoresDoDia, categorias }) {
  if (!diaSelecionado) {
    return (
      <div className="card">
        <p className="estado-vazio">Clique em um dia no calendário pra ver os detalhes.</p>
      </div>
    );
  }

  const nomeCategoria = (id) => categorias.find((c) => c.id === id)?.nome ?? "—";
  const totalDoDia = transacoesDoDia.reduce((soma, t) => soma + Number(t.valor), 0);

  return (
    <div className="card">
      <div className="card-header">
        <h3 style={{ textTransform: "capitalize" }}>{formatarDataLonga(diaSelecionado)}</h3>
        {totalDoDia > 0 && <span className="mono">{formatadorMoeda.format(totalDoDia)}</span>}
      </div>

      {humoresDoDia.length > 0 && (
        <div className="dia-humores-lista">
          {humoresDoDia.map((h) => (
            <span key={h.id} className="dia-humor-item" style={{ color: HUMOR_CONFIG[h.categoria_humor]?.cor }}>
              <span className="dia-humor-pingo" style={{ background: HUMOR_CONFIG[h.categoria_humor]?.cor }} />
              {labelPeriodo[h.periodo]}: {HUMOR_CONFIG[h.categoria_humor]?.label}
            </span>
          ))}
        </div>
      )}

      {transacoesDoDia.length === 0 ? (
        <p className="estado-vazio">Nenhum gasto registrado nesse dia.</p>
      ) : (
        <ul className="lista-transacoes">
          {transacoesDoDia.map((t) => (
            <li key={t.id}>
              <div>
                <strong>{t.descricao}</strong>
                <span className="meta">{nomeCategoria(t.categoria_id)}</span>
              </div>
              <span className="mono valor">{formatadorMoeda.format(Number(t.valor))}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
