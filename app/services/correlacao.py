import statistics
from datetime import date, datetime, time, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import HumorRegistro, Transacao
from app.models.humor_registro import CategoriaHumor, PeriodoDia

# Mapeia o valor numérico do humor para permitir o cálculo de correlação.
# pessimo=1 ... otimo=5
PESO_HUMOR = {
    CategoriaHumor.pessimo: 1,
    CategoriaHumor.ruim: 2,
    CategoriaHumor.neutro: 3,
    CategoriaHumor.bom: 4,
    CategoriaHumor.otimo: 5,
}

# Faixas de horário que definem a qual período do dia uma transação pertence
LIMITES_PERIODO = {
    PeriodoDia.manha: (time(0, 0), time(11, 59, 59)),
    PeriodoDia.tarde: (time(12, 0), time(17, 59, 59)),
    PeriodoDia.noite: (time(18, 0), time(23, 59, 59)),
}


def periodo_da_hora(horario: time) -> PeriodoDia:
    for periodo, (inicio, fim) in LIMITES_PERIODO.items():
        if inicio <= horario <= fim:
            return periodo
    return PeriodoDia.noite  # fallback, não deveria ocorrer


async def correlacao_humor_gasto(
    db: AsyncSession, usuario_id, data_inicio: date, data_fim: date
) -> dict:
    """
    Para cada combinação (data, período) com registro de humor, soma o gasto
    das transações que caíram naquele mesmo período. Retorna a correlação
    (Pearson) entre o peso do humor e o valor gasto, além dos dados ponto a
    ponto para o usuário poder plotar um gráfico.
    """
    humor_query = await db.execute(
        select(HumorRegistro).where(
            HumorRegistro.usuario_id == usuario_id,
            HumorRegistro.data >= data_inicio,
            HumorRegistro.data <= data_fim,
        )
    )
    registros_humor = humor_query.scalars().all()

    transacoes_query = await db.execute(
        select(Transacao).where(
            Transacao.usuario_id == usuario_id,
            Transacao.data_hora >= datetime.combine(data_inicio, time.min, tzinfo=timezone.utc),
            Transacao.data_hora <= datetime.combine(data_fim, time.max, tzinfo=timezone.utc),
        )
    )
    transacoes = transacoes_query.scalars().all()

    # agrupa o total gasto por (data, periodo)
    gasto_por_periodo: dict[tuple[date, PeriodoDia], float] = {}
    for t in transacoes:
        chave = (t.data_hora.date(), periodo_da_hora(t.data_hora.time()))
        gasto_por_periodo[chave] = gasto_por_periodo.get(chave, 0.0) + float(t.valor)

    pontos = []
    for registro in registros_humor:
        chave = (registro.data, registro.periodo)
        gasto = gasto_por_periodo.get(chave, 0.0)
        pontos.append(
            {
                "data": registro.data.isoformat(),
                "periodo": registro.periodo.value,
                "humor": registro.categoria_humor.value,
                "peso_humor": PESO_HUMOR[registro.categoria_humor],
                "gasto": gasto,
            }
        )

    if len(pontos) < 2:
        return {
            "pontos": pontos,
            "correlacao": None,
            "interpretacao": "Dados insuficientes para calcular correlação (mínimo 2 registros de humor no período).",
        }

    pesos = [p["peso_humor"] for p in pontos]
    gastos = [p["gasto"] for p in pontos]

    # statistics.correlation exige variância > 0 nas duas séries
    if len(set(pesos)) < 2 or len(set(gastos)) < 2:
        correlacao = None
    else:
        correlacao = round(statistics.correlation(pesos, gastos), 3)

    interpretacao = _interpretar_correlacao(correlacao)

    return {"pontos": pontos, "correlacao": correlacao, "interpretacao": interpretacao}


def _interpretar_correlacao(correlacao: float | None) -> str:
    if correlacao is None:
        return "Sem variação suficiente nos dados para interpretar a correlação ainda."
    if correlacao <= -0.5:
        return "Forte indício de que humor baixo está associado a MAIS gastos (gasto por compensação)."
    if correlacao <= -0.2:
        return "Leve indício de que humor baixo tende a levar a mais gastos."
    if correlacao < 0.2:
        return "Não há relação clara entre humor e gasto nesse período."
    if correlacao < 0.5:
        return "Leve indício de que humor alto tende a levar a mais gastos."
    return "Forte indício de que humor alto está associado a MAIS gastos (gasto por celebração/recompensa)."
