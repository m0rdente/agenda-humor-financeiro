import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import * as api from "../api";
import Layout from "../components/Layout";
import CalendarGrid from "../components/CalendarGrid";
import DayDetail from "../components/DayDetail";
import { formatarMesAno, paraChaveISO, primeiroEUltimoDiaDoMes } from "../dateUtils";
import { exportarHumorCSV, exportarTransacoesCSV } from "../csvExport";

function paraDataISO(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

export default function AgendaPage() {
  const { token } = useAuth();
  const [mesReferencia, setMesReferencia] = useState(() => {
    const hoje = new Date();
    return new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  });
  const [transacoes, setTransacoes] = useState([]);
  const [humores, setHumores] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [diaSelecionado, setDiaSelecionado] = useState(null);
  const [carregado, setCarregado] = useState(false);
  const [erro, setErro] = useState(null);

  const carregarMes = useCallback(async () => {
    const { primeiroDia, ultimoDia } = primeiroEUltimoDiaDoMes(mesReferencia);
    try {
      const [transacoesResp, humoresResp, categoriasResp] = await Promise.all([
        api.listarTransacoes(token, { dataInicio: paraDataISO(primeiroDia), dataFim: paraDataISO(ultimoDia) }),
        api.listarHumor(token, { dataInicio: paraDataISO(primeiroDia), dataFim: paraDataISO(ultimoDia) }),
        api.listarCategorias(token, "despesa"),
      ]);
      setTransacoes(transacoesResp);
      setHumores(humoresResp);
      setCategorias(categoriasResp);
    } catch (e) {
      setErro(e.message || "Não foi possível carregar a agenda.");
    } finally {
      setCarregado(true);
    }
  }, [token, mesReferencia]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregarMes();
  }, [carregarMes]);

  const totaisPorDia = {};
  for (const t of transacoes) {
    const chave = t.data_hora.slice(0, 10);
    totaisPorDia[chave] = (totaisPorDia[chave] ?? 0) + Number(t.valor);
  }

  const humoresPorDia = {};
  for (const h of humores) {
    const chave = h.data;
    (humoresPorDia[chave] ??= []).push(h);
  }

  function irParaMes(delta) {
    setDiaSelecionado(null);
    setMesReferencia((atual) => new Date(atual.getFullYear(), atual.getMonth() + delta, 1));
  }

  async function aoExportarGastos() {
    const todasTransacoes = await api.listarTransacoes(token);
    exportarTransacoesCSV(todasTransacoes, categorias);
  }

  async function aoExportarHumor() {
    const todoHumor = await api.listarHumor(token);
    exportarHumorCSV(todoHumor);
  }

  return (
    <Layout>
      {erro && <p className="erro-inline erro-geral">{erro}</p>}

      <div className="agenda-cabecalho">
        <h2>{formatarMesAno(mesReferencia)}</h2>
        <div className="agenda-navegacao">
          <button type="button" onClick={() => irParaMes(-1)} aria-label="Mês anterior">
            ‹
          </button>
          <button
            type="button"
            className="link-discreto"
            onClick={() => {
              const hoje = new Date();
              setMesReferencia(new Date(hoje.getFullYear(), hoje.getMonth(), 1));
              setDiaSelecionado(paraChaveISO(hoje));
            }}
          >
            Hoje
          </button>
          <button type="button" onClick={() => irParaMes(1)} aria-label="Próximo mês">
            ›
          </button>
        </div>
        <div className="agenda-export">
          <button type="button" className="link-discreto" onClick={aoExportarGastos}>
            Exportar gastos (CSV)
          </button>
          <button type="button" className="link-discreto" onClick={aoExportarHumor}>
            Exportar humor (CSV)
          </button>
        </div>
      </div>

      {!carregado ? (
        <p className="estado-vazio">Carregando agenda…</p>
      ) : (
        <div className="grade-agenda">
          <CalendarGrid
            mesReferencia={mesReferencia}
            totaisPorDia={totaisPorDia}
            humoresPorDia={humoresPorDia}
            diaSelecionado={diaSelecionado}
            onSelecionarDia={setDiaSelecionado}
          />
          <DayDetail
            diaSelecionado={diaSelecionado}
            transacoesDoDia={transacoes.filter((t) => t.data_hora.slice(0, 10) === diaSelecionado)}
            humoresDoDia={humoresPorDia[diaSelecionado] ?? []}
            categorias={categorias}
          />
        </div>
      )}
    </Layout>
  );
}
