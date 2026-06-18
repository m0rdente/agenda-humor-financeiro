import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

TipoCategoria = Literal["receita", "despesa"]


class CategoriaCreate(BaseModel):
    nome: str = Field(min_length=2, max_length=80)
    tipo: TipoCategoria


class CategoriaRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    usuario_id: uuid.UUID | None
    nome: str
    tipo: str
    criado_em: datetime
