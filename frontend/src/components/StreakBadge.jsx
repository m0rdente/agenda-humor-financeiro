import { calcularStreak } from "../insights";

export default function StreakBadge({ humores }) {
  const { diasConsecutivos, ultimosSete } = calcularStreak(humores);

  const texto =
    diasConsecutivos === 0
      ? "Registre seu humor hoje pra começar uma sequência"
      : diasConsecutivos === 1
        ? "1 dia registrando humor"
        : `${diasConsecutivos} dias seguidos registrando humor`;

  return (
    <div className="card streak-badge">
      <span className="streak-numero mono">{diasConsecutivos}</span>
      <div className="streak-info">
        <span className="streak-texto">{texto}</span>
        <div className="streak-fita">
          {ultimosSete.map((dia) => (
            <span
              key={dia.chave}
              className="streak-ponto"
              style={dia.registrado ? { background: dia.cor } : undefined}
              title={dia.chave}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
