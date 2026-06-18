// Gradiente único de cor, do humor mais baixo ao mais alto — a mesma lógica
// de cor usada no medidor de orçamento (rosé = alerta, sálvia = calmo),
// agora aplicada ao humor.
export const HUMOR_CONFIG = {
  pessimo: { label: "Péssimo", peso: 1, cor: "#a8503c" },
  ruim: { label: "Ruim", peso: 2, cor: "#c17a52" },
  neutro: { label: "Neutro", peso: 3, cor: "#b59a5e" },
  bom: { label: "Bom", peso: 4, cor: "#8a9d63" },
  otimo: { label: "Ótimo", peso: 5, cor: "#5f7a68" },
};

export const PERIODOS = [
  { valor: "manha", label: "Manhã" },
  { valor: "tarde", label: "Tarde" },
  { valor: "noite", label: "Noite" },
];

export function periodoAtualSugerido() {
  const hora = new Date().getHours();
  if (hora < 12) return "manha";
  if (hora < 18) return "tarde";
  return "noite";
}
