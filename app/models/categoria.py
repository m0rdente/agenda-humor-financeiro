import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Categoria(Base):
    """
    Categoria de receita ou despesa.

    usuario_id == None  -> categoria padrão do sistema (visível para todos)
    usuario_id != None  -> categoria customizada, criada por um usuário específico
    """

    __tablename__ = "categorias"
    __table_args__ = (
        UniqueConstraint("usuario_id", "nome", "tipo", name="uq_categoria_usuario_nome_tipo"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    usuario_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=True
    )
    nome: Mapped[str] = mapped_column(String(80), nullable=False)
    # 'receita' ou 'despesa'
    tipo: Mapped[str] = mapped_column(String(20), nullable=False)
    criado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    usuario: Mapped["Usuario | None"] = relationship(back_populates="categorias")
    receitas: Mapped[list["Receita"]] = relationship(back_populates="categoria")
    despesas_fixas: Mapped[list["DespesaFixa"]] = relationship(back_populates="categoria")
    transacoes: Mapped[list["Transacao"]] = relationship(back_populates="categoria")
