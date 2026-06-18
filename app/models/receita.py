import uuid
from datetime import date

from sqlalchemy import Boolean, Date, ForeignKey, Numeric, SmallInteger, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Receita(Base):
    __tablename__ = "receitas"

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
    recorrente: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    # dia do mês em que a receita recorrente é recebida (1-31), nulo se pontual
    dia_recebimento: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    # data em que a receita pontual foi recebida (ou data de referência da recorrente)
    data: Mapped[date] = mapped_column(Date, nullable=False)

    usuario: Mapped["Usuario"] = relationship(back_populates="receitas")
    categoria: Mapped["Categoria"] = relationship(back_populates="receitas")
