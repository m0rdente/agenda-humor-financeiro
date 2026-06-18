from datetime import date, datetime, timezone
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import AlertaEnviado, Orcamento, Transacao


def _primeiro_dia_do_mes(referencia: date) -> date:
    return referencia.replace(day=1)


def _ultimo_dia_do_mes(referencia: date) -> date:
    if referencia.month == 12:
        proximo_mes = referencia.replace(year=referencia.year + 1, month=1, day=1)
    else:
        proximo_mes = referencia.replace(month=referencia.month + 1, day=1)
    from datetime import timedelta

    return proximo_mes - timedelta(days=1)


async def total_gasto_no_mes(db: AsyncSession, usuario_id, referencia: date) -> Decimal:
    """Soma o valor de todas as transações pontuais do usuário no mês de referência."""
    inicio = _primeiro_dia_do_mes(referencia)
    fim = _ultimo_dia_do_mes(referencia)

    resultado = await db.execute(
        select(func.coalesce(func.sum(Transacao.valor), 0)).where(
            Transacao.usuario_id == usuario_id,
            func.date(Transacao.data_hora) >= inicio,
            func.date(Transacao.data_hora) <= fim,
        )
    )
    return Decimal(resultado.scalar_one())


async def avaliar_orcamento(
    db: AsyncSession, orcamento: Orcamento
) -> tuple[Decimal, float, str]:
    """
    Calcula o gasto acumulado do mês do orçamento e classifica o status:
    'dentro_do_limite' | 'proximo_do_limite' | 'estourado'
    """
    total_gasto = await total_gasto_no_mes(db, orcamento.usuario_id, orcamento.mes_ano)
    percentual = float(total_gasto / orcamento.valor_limite * 100) if orcamento.valor_limite else 0.0

    if percentual >= 100:
        status_ = "estourado"
    elif percentual >= orcamento.percentual_alerta:
        status_ = "proximo_do_limite"
    else:
        status_ = "dentro_do_limite"

    return total_gasto, round(percentual, 2), status_


async def disparar_alerta_se_necessario(
    db: AsyncSession, orcamento: Orcamento, canal: str = "email"
) -> AlertaEnviado | None:
    """
    Verifica se o orçamento cruzou o percentual de aviso ou os 100% (estouro) e,
    se ainda não houver um alerta do mesmo tipo registrado neste mês, cria o registro.
    O envio efetivo (e-mail/push) é feito por quem chama esta função
    (ver app/services/email.py), aqui só decidimos SE deve alertar.
    """
    total_gasto, percentual, status_ = await avaliar_orcamento(db, orcamento)

    if status_ == "dentro_do_limite":
        return None

    tipo = "estouro" if status_ == "estourado" else "aviso"

    ja_alertado = await db.execute(
        select(AlertaEnviado).where(
            AlertaEnviado.orcamento_id == orcamento.id,
            AlertaEnviado.tipo == tipo,
        )
    )
    if ja_alertado.scalar_one_or_none() is not None:
        return None  # já avisamos este mês, não duplica

    alerta = AlertaEnviado(
        usuario_id=orcamento.usuario_id,
        orcamento_id=orcamento.id,
        tipo=tipo,
        canal=canal,
        data_envio=datetime.now(timezone.utc),
        valor_no_momento=total_gasto,
        percentual_atingido=percentual,
    )
    db.add(alerta)
    await db.commit()
    await db.refresh(alerta)
    return alerta
