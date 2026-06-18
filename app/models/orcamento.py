import uuid
from datetime import date, datetime

from sqlalchemy import Date, DateTime, ForeignKey, Numeric, SmallInteger, String, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Orcamento(Base):
    """Limite mensal definido pelo usuário, com percentual de aviso configurável."""

    __tablename__ = "orcamentos"
    __table_args__ = (
        UniqueConstraint("usuario_id", "mes_ano", name="uq_orcamento_usuario_mes"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    usuario_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False
    )
    # sempre armazenado como o primeiro dia do mês (ex: 2026-06-01)
    mes_ano: Mapped[date] = mapped_column(Date, nullable=False)
    valor_limite: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    # percentual do limite que dispara o alerta de "aviso" (ex: 80)
    percentual_alerta: Mapped[int] = mapped_column(SmallInteger, default=80, nullable=False)

    usuario: Mapped["Usuario"] = relationship(back_populates="orcamentos")
    alertas: Mapped[list["AlertaEnviado"]] = relationship(back_populates="orcamento")


class AlertaEnviado(Base):
    """Histórico de alertas disparados — evita duplicar avisos no mesmo mês."""

    __tablename__ = "alertas_enviados"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    usuario_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False
    )
    orcamento_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("orcamentos.id", ondelete="CASCADE"), nullable=False
    )
    # 'aviso' (atingiu percentual_alerta) ou 'estouro' (atingiu 100%)
    tipo: Mapped[str] = mapped_column(String(20), nullable=False)
    # canal de envio: 'email', 'push', 'telegram'...
    canal: Mapped[str] = mapped_column(String(20), nullable=False)
    data_envio: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    valor_no_momento: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    percentual_atingido: Mapped[float] = mapped_column(Numeric(5, 2), nullable=False)

    orcamento: Mapped["Orcamento"] = relationship(back_populates="alertas")
