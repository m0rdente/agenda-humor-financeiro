import uuid
from datetime import datetime

from sqlalchemy import DateTime, String, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Usuario(Base):
    __tablename__ = "usuarios"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    nome: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    senha_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    criado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    categorias: Mapped[list["Categoria"]] = relationship(back_populates="usuario")
    receitas: Mapped[list["Receita"]] = relationship(back_populates="usuario")
    despesas_fixas: Mapped[list["DespesaFixa"]] = relationship(back_populates="usuario")
    transacoes: Mapped[list["Transacao"]] = relationship(back_populates="usuario")
    humor_registros: Mapped[list["HumorRegistro"]] = relationship(back_populates="usuario")
    orcamentos: Mapped[list["Orcamento"]] = relationship(back_populates="usuario")
