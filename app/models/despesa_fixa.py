import uuid
from datetime import date

from sqlalchemy import Boolean, Date, ForeignKey, Numeric, SmallInteger, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class DespesaFixa(Base):
    __tablename__ = "despesas_fixas"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    usuario_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False
    )
    categoria_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("categorias.id", ondelete="RESTRICT"), nullable=False
    )
    descricao: Mapped[str] = mapped_column(String(150), nullable=False)
    valor: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    # dia do mês em que a despesa vence (1-31)
    dia_vencimento: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    ativo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    data_inicio: Mapped[date] = mapped_column(Date, nullable=False)
    data_fim: Mapped[date | None] = mapped_column(Date, nullable=True)

    usuario: Mapped["Usuario"] = relationship(back_populates="despesas_fixas")
    categoria: Mapped["Categoria"] = relationship(back_populates="despesas_fixas")
