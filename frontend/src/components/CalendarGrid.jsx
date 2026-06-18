import { DIAS_SEMANA, montarGridDoMes } from "../dateUtils";
import { HUMOR_CONFIG } from "../moodConfig";

const formatadorMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

const hojeChave = (() => {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(
    hoje.getDate()
  ).padStart(2, "0")}`;
})();

export default function CalendarGrid({ mesReferencia, totaisPorDia, humoresPorDia, diaSelecionado, onSelecionarDia }) {
  const semanas = montarGridDoMes(mesReferencia);

  return (
    <div className="calendario-grid">
      <div className="calendario-cabecalho">
        {DIAS_SEMANA.map((dia) => (
          <span key={dia}>{dia}</span>
        ))}
      </div>
      {semanas.map((semana, i) => (
        <div className="calendario-semana" key={i}>
          {semana.map((dia) => {
            const total = totaisPorDia[dia.chave] ?? 0;
            const humores = humoresPorDia[dia.chave] ?? [];
            const ehHoje = dia.chave === hojeChave;
            const selecionado = dia.chave === diaSelecionado;

            return (
              <button
                type="button"
                key={dia.chave}
                className={[
                  "calendario-dia",
                  !dia.noMesAtual && "calendario-dia-fora",
                  ehHoje && "calendario-dia-hoje",
                  selecionado && "calendario-dia-selecionado",
                ]
                  .filter(Boolean)
                  .join(" ")}
                disabled={!dia.noMesAtual}
                onClick={() => onSelecionarDia(dia.chave)}
              >
                <span className="calendario-dia-numero">{dia.data.getDate()}</span>
                {total > 0 && (
                  <span className="calendario-dia-valor mono">{formatadorMoeda.format(total)}</span>
                )}
                {humores.length > 0 && (
                  <span className="calendario-dia-humores">
                    {humores.map((h, idx) => (
                      <span
                        key={idx}
                        className="calendario-dia-pingo"
                        style={{ background: HUMOR_CONFIG[h.categoria_humor]?.cor }}
                      />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
