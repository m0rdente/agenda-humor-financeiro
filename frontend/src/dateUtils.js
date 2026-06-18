const DIAS_SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

function paraChaveISO(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

/**
 * Monta o grid de semanas (cada semana com 7 dias) para o mês de `referencia`,
 * incluindo dias do mês anterior/seguinte só pra completar a primeira/última semana.
 */
function montarGridDoMes(referencia) {
  const ano = referencia.getFullYear();
  const mes = referencia.getMonth();

  const primeiroDiaDoMes = new Date(ano, mes, 1);
  const ultimoDiaDoMes = new Date(ano, mes + 1, 0);

  const inicioGrid = new Date(primeiroDiaDoMes);
  inicioGrid.setDate(inicioGrid.getDate() - inicioGrid.getDay());

  const fimGrid = new Date(ultimoDiaDoMes);
  fimGrid.setDate(fimGrid.getDate() + (6 - fimGrid.getDay()));

  const semanas = [];
  let semanaAtual = [];
  const cursor = new Date(inicioGrid);

  while (cursor <= fimGrid) {
    semanaAtual.push({
      data: new Date(cursor),
      chave: paraChaveISO(cursor),
      noMesAtual: cursor.getMonth() === mes,
    });
    if (semanaAtual.length === 7) {
      semanas.push(semanaAtual);
      semanaAtual = [];
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return semanas;
}

function primeiroEUltimoDiaDoMes(referencia) {
  const ano = referencia.getFullYear();
  const mes = referencia.getMonth();
  return {
    primeiroDia: new Date(ano, mes, 1),
    ultimoDia: new Date(ano, mes + 1, 0),
  };
}

function formatarMesAno(referencia) {
  const texto = referencia.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export { DIAS_SEMANA, paraChaveISO, montarGridDoMes, primeiroEUltimoDiaDoMes, formatarMesAno };
