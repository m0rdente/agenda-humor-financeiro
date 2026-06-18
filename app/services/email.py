import aiosmtplib
from email.message import EmailMessage

from app.config import get_settings

settings = get_settings()


async def enviar_email_alerta(destinatario: str, assunto: str, corpo: str) -> bool:
    """
    Envia um e-mail simples via SMTP assíncrono.
    Funciona com qualquer provedor SMTP com tier gratuito (Brevo, Resend, Gmail
    com senha de app). Se as credenciais não estiverem configuradas (ambiente
    de desenvolvimento), apenas loga e retorna False em vez de falhar.
    """
    if not settings.smtp_host or not settings.smtp_user:
        print(f"[email simulado] Para: {destinatario} | Assunto: {assunto}\n{corpo}")
        return False

    mensagem = EmailMessage()
    mensagem["From"] = settings.smtp_from
    mensagem["To"] = destinatario
    mensagem["Subject"] = assunto
    mensagem.set_content(corpo)

    await aiosmtplib.send(
        mensagem,
        hostname=settings.smtp_host,
        port=settings.smtp_port,
        username=settings.smtp_user,
        password=settings.smtp_password,
        start_tls=True,
    )
    return True


def montar_corpo_alerta(tipo: str, percentual: float, valor_gasto, valor_limite) -> str:
    if tipo == "estouro":
        return (
            f"Você ultrapassou o limite mensal definido.\n\n"
            f"Gasto até agora: R$ {valor_gasto}\n"
            f"Limite definido: R$ {valor_limite}\n"
            f"Percentual consumido: {percentual}%\n"
        )
    return (
        f"Você está se aproximando do seu limite mensal.\n\n"
        f"Gasto até agora: R$ {valor_gasto}\n"
        f"Limite definido: R$ {valor_limite}\n"
        f"Percentual consumido: {percentual}%\n"
    )
