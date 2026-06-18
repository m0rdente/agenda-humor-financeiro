import uuid
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class ReceitaCreate(BaseModel):
    categoria_id: uuid.UUID
    descricao: str = Field(min_length=2, max_length=150)
    valor: Decimal = Field(gt=0)
    recorrente: bool = False
    dia_recebimento: int | None = Field(default=None, ge=1, le=31)
    data: date


class ReceitaRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    categoria_id: uuid.UUID
    descricao: str
    valor: Decimal
    recorrente: bool
    dia_recebimento: int | None
    data: date
