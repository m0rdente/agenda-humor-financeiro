import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.database import get_db
from app.models import Categoria, DespesaFixa, Receita, Transacao, Usuario
from app.schemas.categoria import CategoriaCreate, CategoriaRead

router = APIRouter(prefix="/categorias", tags=["categorias"])


@router.get("", response_model=list[CategoriaRead])
async def listar_categorias(
    tipo: str | None = None,
    usuario: Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Lista categorias do sistema (visíveis a todos) + as customizadas do usuário logado."""
    query = select(Categoria).where(
        or_(Categoria.usuario_id.is_(None), Categoria.usuario_id == usuario.id)
    )
    if tipo:
        query = query.where(Categoria.tipo == tipo)

    resultado = await db.execute(query.order_by(Categoria.nome))
    return resultado.scalars().all()


@router.post("", response_model=CategoriaRead, status_code=status.HTTP_201_CREATED)
async def criar_categoria(
    dados: CategoriaCreate,
    usuario: Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Cria uma categoria customizada, vinculada ao usuário logado."""
    categoria = Categoria(usuario_id=usuario.id, nome=dados.nome, tipo=dados.tipo)
    db.add(categoria)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Você já tem uma categoria com esse nome para esse tipo",
        )
    await db.refresh(categoria)
    return categoria


@router.delete("/{categoria_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remover_categoria(
    categoria_id: uuid.UUID,
    usuario: Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Remove uma categoria customizada do usuário. Categorias do sistema
    (usuario_id nulo) não podem ser removidas. Se a categoria já tiver
    receitas, despesas fixas ou transações associadas, a exclusão é
    bloqueada (409) para não perder histórico financeiro.
    """
    categoria = await db.get(Categoria, categoria_id)
    if categoria is None or categoria.usuario_id != usuario.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Categoria não encontrada")

    for Modelo, label in [
        (Transacao, "transações"),
        (Receita, "receitas"),
        (DespesaFixa, "despesas fixas"),
    ]:
        em_uso = await db.execute(
            select(Modelo.id).where(Modelo.categoria_id == categoria_id).limit(1)
        )
        if em_uso.scalar_one_or_none() is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Essa categoria já tem {label} associadas e não pode ser excluída",
            )

    await db.delete(categoria)
    await db.commit()
