import uuid
from datetime import date

from pydantic import BaseModel, ConfigDict, Field

from app.models.humor_registro import CategoriaHumor, PeriodoDia


class HumorRegistroCreate(BaseModel):
    data: date
    periodo: PeriodoDia
    categoria_humor: CategoriaHumor
    nota_opcional: str | None = Field(default=None, max_length=280)


class HumorRegistroRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    data: date
    periodo: PeriodoDia
    categoria_humor: CategoriaHumor
    nota_opcional: str | None
