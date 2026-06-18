import enum
import uuid
from datetime import date

from sqlalchemy import Date, Enum, ForeignKey, String, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class PeriodoDia(str, enum.Enum):
    manha = "manha"
    tarde = "tarde"
    noite = "noite"


class CategoriaHumor(str, enum.Enum):
    pessimo = "pessimo"
    ruim = "ruim"
    neutro = "neutro"
    bom = "bom"
    otimo = "otimo"


class HumorRegistro(Base):
    __tablename__ = "humor_registros"
    __table_args__ = (
        UniqueConstraint("usuario_id", "data", "periodo", name="uq_humor_usuario_data_periodo"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    usuario_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False
    )
    data: Mapped[date] = mapped_column(Date, nullable=False)
    periodo: Mapped[PeriodoDia] = mapped_column(
        Enum(PeriodoDia, name="periodo_dia_enum"), nullable=False
    )
    categoria_humor: Mapped[CategoriaHumor] = mapped_column(
        Enum(CategoriaHumor, name="categoria_humor_enum"), nullable=False
    )
    nota_opcional: Mapped[str | None] = mapped_column(String(280), nullable=True)

    usuario: Mapped["Usuario"] = relationship(back_populates="humor_registros")
