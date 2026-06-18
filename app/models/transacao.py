import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Numeric, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Transacao(Base):
    """Despesa variável e pontual — a base para a correlação com o humor."""

    __tablename__ = "transacoes"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    usuario_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False
    )
    categoria_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("categorias.id", ondelete="RESTRICT"), nullable=False
    )
    # timestamp completo, com timezone (-> permite mapear a transação a um
    # período do dia (manhã/tarde/noite) e cruzar com o humor daquele período).
    # Precisa ser "with timezone" porque o frontend envia ISO 8601 com offset/UTC.
    data_hora: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    descricao: Mapped[str] = mapped_column(String(150), nullable=False)
    valor: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    forma_pagamento: Mapped[str | None] = mapped_column(String(40), nullable=True)

    usuario: Mapped["Usuario"] = relationship(back_populates="transacoes")
    categoria: Mapped["Categoria"] = relationship(back_populates="transacoes")
