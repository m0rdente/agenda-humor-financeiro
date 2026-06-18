import uuid

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.database import get_db
from app.models import Orcamento, Usuario
from app.schemas.orcamento import OrcamentoCreate, OrcamentoRead, OrcamentoStatus
from app.services.email import enviar_email_alerta, montar_corpo_alerta
from app.services.orcamento import avaliar_orcamento, disparar_alerta_se_necessario

router = APIRouter(prefix="/orcamentos", tags=["orçamentos"])


@router.get("", response_model=list[OrcamentoRead])
async def listar_orcamentos(
    usuario: Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    resultado = await db.execute(
        select(Orcamento).where(Orcamento.usuario_id == usuario.id).order_by(Orcamento.mes_ano.desc())
    )
    return resultado.scalars().all()


@router.post("", response_model=OrcamentoRead, status_code=status.HTTP_201_CREATED)
async def criar_orcamento(
    dados: OrcamentoCreate,
    usuario: Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    orcamento = Orcamento(usuario_id=usuario.id, **dados.model_dump())
    db.add(orcamento)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Já existe um orçamento definido para esse mês",
        )
    await db.refresh(orcamento)
    return orcamento


@router.get("/{orcamento_id}/status", response_model=OrcamentoStatus)
async def status_orcamento(
    orcamento_id: uuid.UUID,
    usuario: Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    orcamento = await db.get(Orcamento, orcamento_id)
    if orcamento is None or orcamento.usuario_id != usuario.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Orçamento não encontrado")

    total_gasto, percentual, status_ = await avaliar_orcamento(db, orcamento)
    return OrcamentoStatus(
        orcamento=orcamento,
        total_gasto=total_gasto,
        percentual_consumido=percentual,
        status=status_,
    )


@router.post("/{orcamento_id}/verificar-alerta", status_code=status.HTTP_200_OK)
async def verificar_alerta(
    orcamento_id: uuid.UUID,
    background_tasks: BackgroundTasks,
    usuario: Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Endpoint pensado para ser chamado por um job agendado (cron) após cada
    transação nova, ou periodicamente. Verifica se o orçamento cruzou o
    percentual de aviso ou os 100%, registra o alerta (sem duplicar no mês)
    e dispara o e-mail em background.
    """
    orcamento = await db.get(Orcamento, orcamento_id)
    if orcamento is None or orcamento.usuario_id != usuario.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Orçamento não encontrado")

    alerta = await disparar_alerta_se_necessario(db, orcamento)
    if alerta is None:
        return {"alerta_disparado": False}

    corpo = montar_corpo_alerta(
        alerta.tipo, float(alerta.percentual_atingido), alerta.valor_no_momento, orcamento.valor_limite
    )
    assunto = "Alerta: limite mensal estourado" if alerta.tipo == "estouro" else "Aviso: você está perto do limite mensal"
    background_tasks.add_task(enviar_email_alerta, usuario.email, assunto, corpo)

    return {"alerta_disparado": True, "tipo": alerta.tipo, "percentual_atingido": float(alerta.percentual_atingido)}
