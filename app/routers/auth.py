from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import (
    criar_access_token,
    criar_refresh_token,
    decodificar_token,
    hash_senha,
    verificar_senha,
)
from app.database import get_db
from app.models import Usuario
from app.schemas.usuario import (
    LoginRequest,
    RefreshRequest,
    TokenResponse,
    UsuarioCreate,
    UsuarioRead,
)

router = APIRouter(prefix="/auth", tags=["autenticação"])


@router.post("/registrar", response_model=UsuarioRead, status_code=status.HTTP_201_CREATED)
async def registrar(dados: UsuarioCreate, db: AsyncSession = Depends(get_db)):
    novo_usuario = Usuario(
        nome=dados.nome,
        email=dados.email,
        senha_hash=hash_senha(dados.senha),
    )
    db.add(novo_usuario)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="E-mail já cadastrado"
        )
    await db.refresh(novo_usuario)
    return novo_usuario


@router.post("/login", response_model=TokenResponse)
async def login(dados: LoginRequest, db: AsyncSession = Depends(get_db)):
    resultado = await db.execute(select(Usuario).where(Usuario.email == dados.email))
    usuario = resultado.scalar_one_or_none()

    # Mensagem genérica de propósito: não revelar se o e-mail existe ou não
    erro_credenciais = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED, detail="E-mail ou senha inválidos"
    )

    if usuario is None or not verificar_senha(dados.senha, usuario.senha_hash):
        raise erro_credenciais

    return TokenResponse(
        access_token=criar_access_token(str(usuario.id)),
        refresh_token=criar_refresh_token(str(usuario.id)),
    )


@router.post("/refresh", response_model=TokenResponse)
async def refresh(dados: RefreshRequest):
    payload = decodificar_token(dados.refresh_token)
    if payload is None or payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token inválido"
        )

    subject = payload["sub"]
    return TokenResponse(
        access_token=criar_access_token(subject),
        refresh_token=criar_refresh_token(subject),
    )
