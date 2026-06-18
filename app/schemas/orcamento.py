import uuid
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class OrcamentoCreate(BaseModel):
    mes_ano: date  # use sempre o dia 1 do mês, ex: 2026-06-01
    valor_limite: Decimal = Field(gt=0)
    percentual_alerta: int = Field(default=80, ge=1, le=100)


class OrcamentoRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    mes_ano: date
    valor_limite: Decimal
    percentual_alerta: int


class OrcamentoStatus(BaseModel):
    """Visão consolidada do orçamento do mês: quanto já foi gasto e em que ponto está."""

    orcamento: OrcamentoRead
    total_gasto: Decimal
    percentual_consumido: float
    status: str  # 'dentro_do_limite' | 'proximo_do_limite' | 'estourado'
