import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class TransacaoCreate(BaseModel):
    categoria_id: uuid.UUID
    data_hora: datetime
    descricao: str = Field(min_length=2, max_length=150)
    valor: Decimal = Field(gt=0)
    forma_pagamento: str | None = Field(default=None, max_length=40)


class TransacaoRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    categoria_id: uuid.UUID
    data_hora: datetime
    descricao: str
    valor: Decimal
    forma_pagamento: str | None
