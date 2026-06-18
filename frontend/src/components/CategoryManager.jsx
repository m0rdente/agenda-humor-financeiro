import { useState } from "react";

export default function CategoryManager({ categorias, onRemover }) {
  const [removendoId, setRemovendoId] = useState(null);
  const [erro, setErro] = useState(null);

  if (categorias.length === 0) return null;

  async function aoRemover(categoria) {
    setErro(null);
    setRemovendoId(categoria.id);
    try {
      await onRemover(categoria.id);
    } catch (e) {
      setErro(
        e.status === 409
          ? `"${categoria.nome}" já tem gastos lançados e não pode ser excluída.`
          : e.message || "Não foi possível excluir essa categoria."
      );
    } finally {
      setRemovendoId(null);
    }
  }

  return (
    <div className="card">
      <div className="card-header">
        <h3>Suas categorias</h3>
      </div>
      <div className="categoria-chips">
        {categorias.map((c) => (
          <span key={c.id} className="categoria-chip">
            {c.nome}
            <button
              type="button"
              title={`Excluir "${c.nome}"`}
              disabled={removendoId === c.id}
              onClick={() => aoRemover(c)}
            >
              ×
            </button>
          </span>
        ))}
      </div>
      {erro && <p className="erro-inline">{erro}</p>}
    </div>
  );
}
