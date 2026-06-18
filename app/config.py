from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Configurações da aplicação, carregadas do .env."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Banco de dados
    database_url: str = "postgresql+asyncpg://usuario:senha@localhost:5432/agenda_humor"

    # JWT
    secret_key: str = "dev-secret-key-troque-em-producao"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7

    # SMTP (alertas por e-mail)
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = "alertas@seuapp.com"

    environment: str = "development"


@lru_cache
def get_settings() -> Settings:
    return Settings()
