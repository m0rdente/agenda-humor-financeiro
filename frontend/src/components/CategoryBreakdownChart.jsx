import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { agregarPorCategoria } from "../insights";

const formatadorMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

// Paleta neutra que cicla, distinta da paleta de humor (pra não confundir os dois significados de cor)
const CORES = ["#5f7a68", "#b5772f", "#7d8fa3", "#a8503c", "#8a9d63", "#6b6f8c"];

function DicaPersonalizada({ active, payload }) {
  if (!active || !payload?.length) return null;
  const { nome, total } = payload[0].payload;
  return (
    <div className="grafico-tooltip">
      <strong>{nome}</strong>
      <span className="mono">{formatadorMoeda.format(total)}</span>
    </div>
  );
}

export default function CategoryBreakdownChart({ transacoes, categorias }) {
  const dados = agregarPorCategoria(transacoes, categorias);

  if (dados.length === 0) {
    return (
      <div className="card">
        <div className="card-header">
          <h3>Por categoria este mês</h3>
        </div>
        <p className="estado-vazio">Nenhum gasto neste mês ainda.</p>
      </div>
    );
  }

  const altura = Math.max(dados.length * 36, 80);

  return (
    <div className="card">
      <div className="card-header">
        <h3>Por categoria este mês</h3>
      </div>
      <ResponsiveContainer width="100%" height={altura}>
        <BarChart data={dados} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="nome"
            width={110}
            tick={{ fontSize: 12, fill: "var(--ink-soft)" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<DicaPersonalizada />} cursor={{ fill: "var(--paper-deep)" }} />
          <Bar dataKey="total" radius={[0, 6, 6, 0]} barSize={16}>
            {dados.map((_, i) => (
              <Cell key={i} fill={CORES[i % CORES.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
