from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.database import get_db
from app.models import DespesaFixa, Usuario
from app.schemas.despesa_fixa import DespesaFixaCreate, DespesaFixaRead

router = APIRouter(prefix="/despesas-fixas", tags=["despesas fixas"])


@router.post("", response_model=DespesaFixaRead, status_code=status.HTTP_201_CREATED)
async def criar_despesa_fixa(
    dados: DespesaFixaCreate,
    usuario: Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    despesa = DespesaFixa(usuario_id=usuario.id, **dados.model_dump())
    db.add(despesa)
    await db.commit()
    await db.refresh(despesa)
    return despesa


@router.get("", response_model=list[DespesaFixaRead])
async def listar_despesas_fixas(
    apenas_ativas: bool = True,
    usuario: Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    query = select(DespesaFixa).where(DespesaFixa.usuario_id == usuario.id)
    if apenas_ativas:
        query = query.where(DespesaFixa.ativo.is_(True))

    resultado = await db.execute(query.order_by(DespesaFixa.dia_vencimento))
    return resultado.scalars().all()
