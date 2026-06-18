import uuid
from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.database import get_db
from app.models import Transacao, Usuario
from app.schemas.transacao import TransacaoCreate, TransacaoRead

router = APIRouter(prefix="/transacoes", tags=["transações"])


@router.post("", response_model=TransacaoRead, status_code=status.HTTP_201_CREATED)
async def criar_transacao(
    dados: TransacaoCreate,
    usuario: Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    transacao = Transacao(usuario_id=usuario.id, **dados.model_dump())
    db.add(transacao)
    await db.commit()
    await db.refresh(transacao)
    return transacao


@router.get("", response_model=list[TransacaoRead])
async def listar_transacoes(
    data_inicio: date | None = None,
    data_fim: date | None = None,
    usuario: Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    query = select(Transacao).where(Transacao.usuario_id == usuario.id)
    if data_inicio:
        query = query.where(
            Transacao.data_hora >= datetime.combine(data_inicio, datetime.min.time(), tzinfo=timezone.utc)
        )
    if data_fim:
        query = query.where(
            Transacao.data_hora <= datetime.combine(data_fim, datetime.max.time(), tzinfo=timezone.utc)
        )

    resultado = await db.execute(query.order_by(Transacao.data_hora.desc()))
    return resultado.scalars().all()


@router.delete("/{transacao_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remover_transacao(
    transacao_id: uuid.UUID,
    usuario: Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    transacao = await db.get(Transacao, transacao_id)
    if transacao is None or transacao.usuario_id != usuario.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transação não encontrada")

    await db.delete(transacao)
    await db.commit()
