import { useState } from "react";
import { HUMOR_CONFIG, PERIODOS, periodoAtualSugerido } from "../moodConfig";

export default function MoodLogger({ onRegistrar }) {
  const [periodo, setPeriodo] = useState(periodoAtualSugerido());
  const [enviando, setEnviando] = useState(null); // categoria sendo enviada
  const [confirmado, setConfirmado] = useState(null);
  const [erro, setErro] = useState(null);

  async function aoClicar(categoria) {
    setEnviando(categoria);
    setErro(null);
    try {
      await onRegistrar({ periodo, categoria_humor: categoria });
      setConfirmado(categoria);
      setTimeout(() => setConfirmado(null), 2500);
    } catch (e) {
      setErro(
        e.status === 409
          ? "Você já registrou seu humor para esse período hoje."
          : e.message || "Não foi possível registrar seu humor agora."
      );
    } finally {
      setEnviando(null);
    }
  }

  return (
    <div className="card mood-logger">
      <div className="card-header">
        <h3>Como você está agora?</h3>
        <div className="periodo-seletor">
          {PERIODOS.map((p) => (
            <button
              key={p.valor}
              type="button"
              className={periodo === p.valor ? "periodo-ativo" : ""}
              onClick={() => {
                setPeriodo(p.valor);
                setErro(null);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mood-botoes">
        {Object.entries(HUMOR_CONFIG).map(([chave, cfg]) => (
          <button
            key={chave}
            type="button"
            className="mood-botao"
            style={{ "--cor-humor": cfg.cor }}
            disabled={enviando !== null}
            onClick={() => aoClicar(chave)}
          >
            <RostoHumor peso={cfg.peso} />
            <span>{cfg.label}</span>
            {confirmado === chave && <span className="mood-confirmado">registrado</span>}
          </button>
        ))}
      </div>
      {erro && <p className="erro-inline">{erro}</p>}
    </div>
  );
}

// Rosto minimalista, expressão muda com o peso do humor (1 a 5) — evita emoji genérico.
// peso baixo (péssimo) -> cantos baixos, meio alto (boca em "arco para baixo" / triste)
// peso alto (ótimo)    -> cantos altos, meio baixo (boca em "U" / sorriso)
function RostoHumor({ peso }) {
  const curvaBoca = { 1: -6, 2: -3, 3: 0, 4: 3, 5: 6 }[peso];
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      <circle cx="14" cy="14" r="12.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="9.5" cy="11.5" r="1.3" fill="currentColor" />
      <circle cx="18.5" cy="11.5" r="1.3" fill="currentColor" />
      <path
        d={`M 9 ${18 - curvaBoca} Q 14 ${18 + curvaBoca} 19 ${18 - curvaBoca}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
