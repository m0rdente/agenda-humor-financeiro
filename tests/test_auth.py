from httpx import AsyncClient


async def test_registrar_e_logar(client: AsyncClient):
    r = await client.post(
        "/auth/registrar",
        json={"nome": "Ana", "email": "ana@example.com", "senha": "senhaSegura123"},
    )
    assert r.status_code == 201
    assert r.json()["email"] == "ana@example.com"

    r = await client.post("/auth/login", json={"email": "ana@example.com", "senha": "senhaSegura123"})
    assert r.status_code == 200
    corpo = r.json()
    assert "access_token" in corpo
    assert "refresh_token" in corpo


async def test_login_com_senha_errada_falha(client: AsyncClient):
    await client.post(
        "/auth/registrar",
        json={"nome": "Bia", "email": "bia@example.com", "senha": "senhaSegura123"},
    )
    r = await client.post("/auth/login", json={"email": "bia@example.com", "senha": "senhaErrada"})
    assert r.status_code == 401


async def test_email_duplicado_da_conflito(client: AsyncClient):
    payload = {"nome": "Carla", "email": "carla@example.com", "senha": "senhaSegura123"}
    r1 = await client.post("/auth/registrar", json=payload)
    r2 = await client.post("/auth/registrar", json=payload)
    assert r1.status_code == 201
    assert r2.status_code == 409


async def test_endpoint_protegido_sem_token_retorna_401(client: AsyncClient):
    r = await client.get("/transacoes")
    assert r.status_code == 401


async def test_refresh_token_gera_novo_access_token(client: AsyncClient):
    await client.post(
        "/auth/registrar",
        json={"nome": "Duda", "email": "duda@example.com", "senha": "senhaSegura123"},
    )
    r = await client.post("/auth/login", json={"email": "duda@example.com", "senha": "senhaSegura123"})
    refresh_token = r.json()["refresh_token"]

    r = await client.post("/auth/refresh", json={"refresh_token": refresh_token})
    assert r.status_code == 200
    assert "access_token" in r.json()
