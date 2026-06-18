import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import * as api from "../api";
import Layout from "../components/Layout";
import MoodLogger from "../components/MoodLogger";
import TransactionForm from "../components/TransactionForm";
import TransactionList from "../components/TransactionList";
import BudgetGauge from "../components/BudgetGauge";
import CorrelationChart from "../components/CorrelationChart";
import CategoryManager from "../components/CategoryManager";
import CategoryBreakdownChart from "../components/CategoryBreakdownChart";
import StreakBadge from "../components/StreakBadge";
import WeekSummary from "../components/WeekSummary";

function primeiroDiaDoMesAtual() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-01`;
}

export default function DashboardPage() {
  const { token } = useAuth();

  const [categorias, setCategorias] = useState([]);
  const [transacoes, setTransacoes] = useState([]);
  const [humores, setHumores] = useState([]);
  const [correlacao, setCorrelacao] = useState(null);
  const [statusOrcamentoAtual, setStatusOrcamentoAtual] = useState(null);
  const [orcamentoAtualId, setOrcamentoAtualId] = useState(null);
  const [erroGeral, setErroGeral] = useState(null);
  const [carregado, setCarregado] = useState(false);

  const carregarOrcamentoDoMes = useCallback(async () => {
    const orcamentos = await api.listarOrcamentos(token);
    const mesAtual = primeiroDiaDoMesAtual();
    const orcamentoDoMes = orcamentos.find((o) => o.mes_ano === mesAtual);
    if (orcamentoDoMes) {
      setOrcamentoAtualId(orcamentoDoMes.id);
      setStatusOrcamentoAtual(await api.statusOrcamento(token, orcamentoDoMes.id));
    } else {
      setOrcamentoAtualId(null);
      setStatusOrcamentoAtual(null);
    }
  }, [token]);

  const carregarTudo = useCallback(async () => {
    try {
      const [categoriasResp, transacoesResp, humoresResp, correlacaoResp] = await Promise.all([
        api.listarCategorias(token, "despesa"),
        api.listarTransacoes(token),
        api.listarHumor(token),
        api.correlacaoHumorGasto(token),
      ]);
      setCategorias(categoriasResp);
      setTransacoes(transacoesResp);
      setHumores(humoresResp);
      setCorrelacao(correlacaoResp);
      await carregarOrcamentoDoMes();
    } catch (e) {
      setErroGeral(e.message || "Não foi possível carregar seus dados.");
    } finally {
      setCarregado(true);
    }
  }, [token, carregarOrcamentoDoMes]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregarTudo();
  }, [carregarTudo]);

  async function aoRegistrarHumor(dados) {
    await api.registrarHumor(token, { ...dados, data: new Date().toISOString().slice(0, 10) });
    const [correlacaoResp, humoresResp] = await Promise.all([
      api.correlacaoHumorGasto(token),
      api.listarHumor(token),
    ]);
    setCorrelacao(correlacaoResp);
    setHumores(humoresResp);
  }

  async function aoCriarCategoria(nome) {
    const categoria = await api.criarCategoria(token, nome, "despesa");
    setCategorias((atual) => [...atual, categoria]);
    return categoria;
  }

  async function aoCriarTransacao(dados) {
    await api.criarTransacao(token, dados);
    const [transacoesResp, correlacaoResp] = await Promise.all([
      api.listarTransacoes(token),
      api.correlacaoHumorGasto(token),
    ]);
    setTransacoes(transacoesResp);
    setCorrelacao(correlacaoResp);
    if (orcamentoAtualId) {
      setStatusOrcamentoAtual(await api.statusOrcamento(token, orcamentoAtualId));
      await api.verificarAlerta(token, orcamentoAtualId);
    }
  }

  async function aoRemoverTransacao(id) {
    await api.removerTransacao(token, id);
    setTransacoes((atual) => atual.filter((t) => t.id !== id));
    setCorrelacao(await api.correlacaoHumorGasto(token));
    if (orcamentoAtualId) {
      setStatusOrcamentoAtual(await api.statusOrcamento(token, orcamentoAtualId));
    }
  }

  async function aoRemoverCategoria(id) {
    await api.removerCategoria(token, id);
    setCategorias((atual) => atual.filter((c) => c.id !== id));
  }

  async function aoCriarOrcamento(dados) {
    await api.criarOrcamento(token, { ...dados, mes_ano: primeiroDiaDoMesAtual() });
    await carregarOrcamentoDoMes();
  }

  if (!carregado) {
    return (
      <Layout>
        <p className="estado-vazio">Carregando seus dados…</p>
      </Layout>
    );
  }

  const mesAtualPrefixo = primeiroDiaDoMesAtual().slice(0, 7);
  const transacoesDoMes = transacoes.filter((t) => t.data_hora.slice(0, 7) === mesAtualPrefixo);

  return (
    <Layout>
      {erroGeral && <p className="erro-inline erro-geral">{erroGeral}</p>}

      <div className="grade-dashboard">
        <div className="coluna-principal">
          <MoodLogger onRegistrar={aoRegistrarHumor} />
          <StreakBadge humores={humores} />
          <CorrelationChart correlacao={correlacao} />
          <CategoryBreakdownChart transacoes={transacoesDoMes} categorias={categorias} />
          <TransactionList transacoes={transacoes} categorias={categorias} onRemover={aoRemoverTransacao} />
        </div>
        <div className="coluna-lateral">
          <WeekSummary transacoes={transacoes} humores={humores} />
          <BudgetGauge statusOrcamento={statusOrcamentoAtual} onCriarOrcamento={aoCriarOrcamento} />
          <TransactionForm
            categorias={categorias}
            onCriarCategoria={aoCriarCategoria}
            onCriar={aoCriarTransacao}
          />
          <CategoryManager categorias={categorias} onRemover={aoRemoverCategoria} />
        </div>
      </div>
    </Layout>
  );
}
