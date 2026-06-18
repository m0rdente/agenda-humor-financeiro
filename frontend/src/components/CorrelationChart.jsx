import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { HUMOR_CONFIG, PERIODOS } from "../moodConfig";

const formatadorMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const labelPeriodo = Object.fromEntries(PERIODOS.map((p) => [p.valor, p.label]));

function rotuloPonto(ponto) {
  const data = new Date(ponto.data + "T00:00:00");
  const dataCurta = data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  return `${dataCurta} ${labelPeriodo[ponto.periodo]?.slice(0, 3)}`;
}

function PontoPersonalizado({ cx, cy, payload }) {
  const cor = HUMOR_CONFIG[payload.humor]?.cor ?? "var(--ink)";
  // raio cresce com a raiz do gasto, pra não deixar gastos grandes dominando demais o desenho
  const raio = 4 + Math.sqrt(payload.gasto) * 0.9;
  return <circle cx={cx} cy={cy} r={raio} fill={cor} stroke="var(--paper-card)" strokeWidth={1.5} />;
}

function DicaPersonalizada({ active, payload }) {
  if (!active || !payload?.length) return null;
  const ponto = payload[0].payload;
  return (
    <div className="grafico-tooltip">
      <strong>{HUMOR_CONFIG[ponto.humor]?.label}</strong>
      <span>{rotuloPonto(ponto)}</span>
      <span className="mono">{formatadorMoeda.format(ponto.gasto)}</span>
    </div>
  );
}

export default function CorrelationChart({ correlacao }) {
  if (!correlacao) return null;

  const { pontos, correlacao: r, interpretacao } = correlacao;

  if (pontos.length === 0) {
    return (
      <div className="card">
        <div className="card-header">
          <h3>Humor x gasto</h3>
        </div>
        <p className="estado-vazio">
          Registre seu humor por alguns dias para começar a ver o padrão aqui.
        </p>
      </div>
    );
  }

  const dados = pontos.map((p) => ({ ...p, label: rotuloPonto(p) }));

  return (
    <div className="card card-grafico">
      <div className="card-header">
        <h3>Humor x gasto</h3>
        {r !== null && <span className="mono correlacao-valor">r = {r}</span>}
      </div>

      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={dados} margin={{ top: 10, right: 16, bottom: 0, left: -16 }}>
          <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "var(--ink-soft)" }}
            axisLine={{ stroke: "var(--line)" }}
            tickLine={false}
          />
          <YAxis
            domain={[0.5, 5.5]}
            ticks={[1, 2, 3, 4, 5]}
            tickFormatter={(v) =>
              Object.values(HUMOR_CONFIG).find((c) => c.peso === v)?.label.slice(0, 3) ?? ""
            }
            tick={{ fontSize: 11, fill: "var(--ink-soft)" }}
            axisLine={false}
            tickLine={false}
            width={48}
          />
          <Tooltip content={<DicaPersonalizada />} />
          <Line
            type="monotone"
            dataKey="peso_humor"
            stroke="var(--ink-soft)"
            strokeWidth={1.5}
            dot={<PontoPersonalizado />}
            activeDot={false}
          />
        </LineChart>
      </ResponsiveContainer>

      <p className="grafico-legenda-texto">
        O tamanho do ponto é proporcional ao quanto foi gasto naquele período. {interpretacao}
      </p>
    </div>
  );
}
