function escaparCampoCSV(valor) {
  const texto = String(valor ?? "");
  if (/[",\n;]/.test(texto)) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

function paraCSV(cabecalho, linhas) {
  const todas = [cabecalho, ...linhas];
  return todas.map((linha) => linha.map(escaparCampoCSV).join(";")).join("\r\n");
}

function baixarArquivo(conteudo, nomeArquivo, tipo = "text/csv;charset=utf-8;") {
  // BOM no início ajuda o Excel a reconhecer UTF-8 corretamente (acentos)
  const blob = new Blob(["\uFEFF" + conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function gerarCSVTransacoes(transacoes, categorias) {
  const nomeCategoria = (id) => categorias.find((c) => c.id === id)?.nome ?? "—";
  const linhas = transacoes.map((t) => [
    new Date(t.data_hora).toLocaleDateString("pt-BR"),
    new Date(t.data_hora).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    nomeCategoria(t.categoria_id),
    t.descricao,
    Number(t.valor).toFixed(2).replace(".", ","),
    t.forma_pagamento ?? "",
  ]);
  return paraCSV(["Data", "Hora", "Categoria", "Descrição", "Valor (R$)", "Forma de pagamento"], linhas);
}

export function gerarCSVHumor(humores) {
  const labelPeriodo = { manha: "Manhã", tarde: "Tarde", noite: "Noite" };
  const labelHumor = { pessimo: "Péssimo", ruim: "Ruim", neutro: "Neutro", bom: "Bom", otimo: "Ótimo" };
  const linhas = humores.map((h) => [
    new Date(h.data + "T00:00:00").toLocaleDateString("pt-BR"),
    labelPeriodo[h.periodo] ?? h.periodo,
    labelHumor[h.categoria_humor] ?? h.categoria_humor,
    h.nota_opcional ?? "",
  ]);
  return paraCSV(["Data", "Período", "Humor", "Nota"], linhas);
}

export function exportarTransacoesCSV(transacoes, categorias) {
  baixarArquivo(gerarCSVTransacoes(transacoes, categorias), `gastos_${new Date().toISOString().slice(0, 10)}.csv`);
}

export function exportarHumorCSV(humores) {
  baixarArquivo(gerarCSVHumor(humores), `humor_${new Date().toISOString().slice(0, 10)}.csv`);
}
