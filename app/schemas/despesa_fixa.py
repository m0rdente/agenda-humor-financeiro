import uuid
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class DespesaFixaCreate(BaseModel):
    categoria_id: uuid.UUID
    descricao: str = Field(min_length=2, max_length=150)
    valor: Decimal = Field(gt=0)
    dia_vencimento: int = Field(ge=1, le=31)
    data_inicio: date
    data_fim: date | None = None


class DespesaFixaRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    categoria_id: uuid.UUID
    descricao: str
    valor: Decimal
    dia_vencimento: int
    ativo: bool
    data_inicio: date
    data_fim: date | None
