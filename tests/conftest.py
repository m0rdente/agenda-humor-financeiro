import asyncio

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from app.database import Base, get_db
from app.main import app

# Banco isolado, separado do banco de desenvolvimento — nunca aponte isso
# para o mesmo banco usado em produção/desenvolvimento.
TEST_DATABASE_URL = "postgresql+asyncpg://agenda_user:agenda_pass@localhost:5432/agenda_humor_test"


def _executar(coro_factory):
    """Roda uma corrotina em um loop de asyncio próprio, isolado do pytest-asyncio."""
    asyncio.run(coro_factory())


@pytest.fixture(scope="session", autouse=True)
def preparar_banco_de_teste():
    """Cria todas as tabelas antes da suíte e derruba tudo ao final.

    Usa um engine descartável, criado e fechado dentro do mesmo asyncio.run(),
    para não compartilhar pool de conexões com os testes (que rodam em loops
    de evento próprios, gerenciados pelo pytest-asyncio).
    """

    async def criar():
        engine = create_async_engine(TEST_DATABASE_URL)
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.drop_all)
            await conn.run_sync(Base.metadata.create_all)
        await engine.dispose()

    async def derrubar():
        engine = create_async_engine(TEST_DATABASE_URL)
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.drop_all)
        await engine.dispose()

    _executar(criar)
    yield
    _executar(derrubar)


@pytest.fixture
async def client():
    """
    Cria um engine novo por teste (vinculado ao loop de evento do teste atual),
    sobrescreve a dependência get_db da app, e limpa os dados ao final.
    """
    engine = create_async_engine(TEST_DATABASE_URL, poolclass=NullPool)
    session_factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async def _override_get_db():
        async with session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = _override_get_db

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac

    app.dependency_overrides.pop(get_db, None)

    async with engine.begin() as conn:
        for tabela in reversed(Base.metadata.sorted_tables):
            await conn.execute(tabela.delete())

    await engine.dispose()


@pytest.fixture
async def usuario_autenticado(client: AsyncClient):
    """Cria um usuário, faz login e devolve (headers, email) prontos para uso nos testes."""
    email = "teste@example.com"
    senha = "senhaSegura123"

    await client.post("/auth/registrar", json={"nome": "Usuária Teste", "email": email, "senha": senha})
    r = await client.post("/auth/login", json={"email": email, "senha": senha})
    token = r.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}, email
