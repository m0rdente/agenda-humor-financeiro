from datetime import date, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.database import get_db
from app.models import Usuario
from app.services.correlacao import correlacao_humor_gasto

router = APIRouter(prefix="/analise", tags=["análise"])


@router.get("/correlacao-humor-gasto")
async def obter_correlacao(
    data_inicio: date | None = None,
    data_fim: date | None = None,
    usuario: Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Cruza os registros de humor com os gastos do mesmo período do dia
    (manhã/tarde/noite) e retorna a correlação estatística entre eles,
    junto com os pontos brutos para o usuário plotar no frontend.

    Sem parâmetros, analisa os últimos 30 dias.
    """
    if data_fim is None:
        data_fim = date.today()
    if data_inicio is None:
        data_inicio = data_fim - timedelta(days=30)

    return await correlacao_humor_gasto(db, usuario.id, data_inicio, data_fim)
