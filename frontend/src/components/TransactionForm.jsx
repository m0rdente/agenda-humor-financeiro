import { useState } from "react";

export default function TransactionForm({ categorias, onCriarCategoria, onCriar }) {
  const [categoriaId, setCategoriaId] = useState("");
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [novaCategoria, setNovaCategoria] = useState("");
  const [mostrarNovaCategoria, setMostrarNovaCategoria] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);

  // categorias chegam de um fetch assíncrono e podem mudar depois do primeiro
  // render; se o valor escolhido não existir mais na lista, cai pra primeira opção.
  const categoriaEfetiva = categorias.some((c) => c.id === categoriaId)
    ? categoriaId
    : categorias[0]?.id ?? "";

  async function aoSubmeter(evento) {
    evento.preventDefault();
    setErro(null);

    let categoriaParaUsar = categoriaEfetiva;
    setEnviando(true);
    try {
      if (mostrarNovaCategoria && novaCategoria.trim()) {
        const criada = await onCriarCategoria(novaCategoria.trim());
        categoriaParaUsar = criada.id;
      }
      if (!categoriaParaUsar) {
        setErro("Escolha ou crie uma categoria.");
        return;
      }
      await onCriar({
        categoria_id: categoriaParaUsar,
        data_hora: new Date().toISOString(),
        descricao,
        valor,
      });
      setDescricao("");
      setValor("");
      setNovaCategoria("");
      setMostrarNovaCategoria(false);
    } catch (e) {
      setErro(e.message || "Não foi possível lançar essa transação.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="card">
      <div className="card-header">
        <h3>Lançar um gasto</h3>
      </div>
      <form onSubmit={aoSubmeter} className="transacao-form">
        <label>
          Descrição
          <input
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Ex: almoço, uber, assinatura…"
            required
            minLength={2}
          />
        </label>

        <div className="linha-dupla">
          <label>
            Valor (R$)
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              required
            />
          </label>

          <label>
            Categoria
            {!mostrarNovaCategoria ? (
              <select value={categoriaEfetiva} onChange={(e) => setCategoriaId(e.target.value)}>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            ) : (
              <input
                value={novaCategoria}
                onChange={(e) => setNovaCategoria(e.target.value)}
                placeholder="Nome da nova categoria"
                required
              />
            )}
          </label>
        </div>

        <button
          type="button"
          className="link-discreto"
          onClick={() => setMostrarNovaCategoria((v) => !v)}
        >
          {mostrarNovaCategoria ? "Usar categoria existente" : "+ Criar nova categoria"}
        </button>

        {erro && <p className="erro-inline">{erro}</p>}

        <button className="botao-primario" type="submit" disabled={enviando}>
          {enviando ? "Lançando…" : "Lançar gasto"}
        </button>
      </form>
    </div>
  );
}
