from datetime import date

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.database import get_db
from app.models import HumorRegistro, Usuario
from app.schemas.humor_registro import HumorRegistroCreate, HumorRegistroRead

router = APIRouter(prefix="/humor", tags=["humor"])


@router.post("", response_model=HumorRegistroRead, status_code=status.HTTP_201_CREATED)
async def registrar_humor(
    dados: HumorRegistroCreate,
    usuario: Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    registro = HumorRegistro(usuario_id=usuario.id, **dados.model_dump())
    db.add(registro)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Já existe um registro de humor para esse dia e período",
        )
    await db.refresh(registro)
    return registro


@router.get("", response_model=list[HumorRegistroRead])
async def listar_humor(
    data_inicio: date | None = None,
    data_fim: date | None = None,
    usuario: Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    query = select(HumorRegistro).where(HumorRegistro.usuario_id == usuario.id)
    if data_inicio:
        query = query.where(HumorRegistro.data >= data_inicio)
    if data_fim:
        query = query.where(HumorRegistro.data <= data_fim)

    resultado = await db.execute(query.order_by(HumorRegistro.data.desc()))
    return resultado.scalars().all()
