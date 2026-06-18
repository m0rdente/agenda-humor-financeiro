from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.database import get_db
from app.models import Receita, Usuario
from app.schemas.receita import ReceitaCreate, ReceitaRead

router = APIRouter(prefix="/receitas", tags=["receitas"])


@router.post("", response_model=ReceitaRead, status_code=status.HTTP_201_CREATED)
async def criar_receita(
    dados: ReceitaCreate,
    usuario: Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    receita = Receita(usuario_id=usuario.id, **dados.model_dump())
    db.add(receita)
    await db.commit()
    await db.refresh(receita)
    return receita


@router.get("", response_model=list[ReceitaRead])
async def listar_receitas(
    usuario: Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    resultado = await db.execute(
        select(Receita).where(Receita.usuario_id == usuario.id).order_by(Receita.data.desc())
    )
    return resultado.scalars().all()
