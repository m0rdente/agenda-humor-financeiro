import { HUMOR_CONFIG } from "./moodConfig";

function chaveISO(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

/**
 * Soma o valor gasto por categoria dentro de um intervalo de transações já filtrado.
 * Retorna ordenado do maior para o menor gasto.
 */
export function agregarPorCategoria(transacoes, categorias) {
  const totalPorId = {};
  for (const t of transacoes) {
    totalPorId[t.categoria_id] = (totalPorId[t.categoria_id] ?? 0) + Number(t.valor);
  }
  return Object.entries(totalPorId)
    .map(([categoriaId, total]) => ({
      categoriaId,
      nome: categorias.find((c) => c.id === categoriaId)?.nome ?? "Sem categoria",
      total,
    }))
    .sort((a, b) => b.total - a.total);
}

/**
 * Calcula quantos dias consecutivos (contando hoje pra trás) têm pelo menos
 * um registro de humor, e monta a fita dos últimos 7 dias pra exibição.
 */
export function calcularStreak(humores, hoje = new Date()) {
  const diasComRegistro = new Set(humores.map((h) => h.data));

  let diasConsecutivos = 0;
  const cursor = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  while (diasComRegistro.has(chaveISO(cursor))) {
    diasConsecutivos += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const ultimosSete = [];
  const cursorSete = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  cursorSete.setDate(cursorSete.getDate() - 6);
  for (let i = 0; i < 7; i++) {
    const chave = chaveISO(cursorSete);
    const humorDoDia = humores.find((h) => h.data === chave);
    ultimosSete.push({
      chave,
      registrado: Boolean(humorDoDia),
      cor: humorDoDia ? HUMOR_CONFIG[humorDoDia.categoria_humor]?.cor : null,
    });
    cursorSete.setDate(cursorSete.getDate() + 1);
  }

  return { diasConsecutivos, ultimosSete };
}

function somaNoIntervalo(transacoes, inicio, fim) {
  return transacoes.reduce((soma, t) => {
    const data = new Date(t.data_hora);
    return data >= inicio && data <= fim ? soma + Number(t.valor) : soma;
  }, 0);
}

function humorMedioNoIntervalo(humores, inicioChave, fimChave) {
  const doIntervalo = humores.filter((h) => h.data >= inicioChave && h.data <= fimChave);
  if (doIntervalo.length === 0) return null;
  const somaPesos = doIntervalo.reduce((soma, h) => soma + (HUMOR_CONFIG[h.categoria_humor]?.peso ?? 0), 0);
  const media = somaPesos / doIntervalo.length;
  const maisProximo = Object.entries(HUMOR_CONFIG).reduce((melhor, [chave, cfg]) =>
    Math.abs(cfg.peso - media) < Math.abs(HUMOR_CONFIG[melhor].peso - media) ? chave : melhor
  , Object.keys(HUMOR_CONFIG)[0]);
  return { media, label: HUMOR_CONFIG[maisProximo].label, cor: HUMOR_CONFIG[maisProximo].cor };
}

/**
 * Compara os últimos 7 dias (incluindo hoje) com os 7 dias anteriores a esses,
 * tanto em gasto total quanto em humor médio.
 */
export function calcularResumoSemanal(transacoes, humores, hoje = new Date()) {
  const fimAtual = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 23, 59, 59, 999);
  const inicioAtual = new Date(fimAtual);
  inicioAtual.setDate(inicioAtual.getDate() - 6);
  inicioAtual.setHours(0, 0, 0, 0);

  const fimAnterior = new Date(inicioAtual);
  fimAnterior.setDate(fimAnterior.getDate() - 1);
  fimAnterior.setHours(23, 59, 59, 999);
  const inicioAnterior = new Date(fimAnterior);
  inicioAnterior.setDate(inicioAnterior.getDate() - 6);
  inicioAnterior.setHours(0, 0, 0, 0);

  const totalAtual = somaNoIntervalo(transacoes, inicioAtual, fimAtual);
  const totalAnterior = somaNoIntervalo(transacoes, inicioAnterior, fimAnterior);

  let deltaPercentual = null;
  if (totalAnterior > 0) {
    deltaPercentual = ((totalAtual - totalAnterior) / totalAnterior) * 100;
  } else if (totalAtual > 0) {
    deltaPercentual = 100;
  }

  const humorAtual = humorMedioNoIntervalo(humores, chaveISO(inicioAtual), chaveISO(fimAtual));
  const humorAnterior = humorMedioNoIntervalo(humores, chaveISO(inicioAnterior), chaveISO(fimAnterior));

  return { totalAtual, totalAnterior, deltaPercentual, humorAtual, humorAnterior };
}
