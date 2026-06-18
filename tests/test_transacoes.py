from httpx import AsyncClient


async def test_criar_categoria_customizada(client: AsyncClient, usuario_autenticado):
    headers, _ = usuario_autenticado

    r = await client.post("/categorias", json={"nome": "Pets", "tipo": "despesa"}, headers=headers)
    assert r.status_code == 201
    assert r.json()["nome"] == "Pets"

    r = await client.get("/categorias", headers=headers)
    nomes = [c["nome"] for c in r.json()]
    assert "Pets" in nomes


async def test_criar_e_listar_transacao(client: AsyncClient, usuario_autenticado):
    headers, _ = usuario_autenticado

    r = await client.post("/categorias", json={"nome": "Lazer", "tipo": "despesa"}, headers=headers)
    categoria_id = r.json()["id"]

    r = await client.post(
        "/transacoes",
        json={
            "categoria_id": categoria_id,
            "data_hora": "2026-06-10T19:30:00",
            "descricao": "Cinema",
            "valor": "45.00",
            "forma_pagamento": "cartao",
        },
        headers=headers,
    )
    assert r.status_code == 201

    r = await client.get("/transacoes", headers=headers)
    assert r.status_code == 200
    assert len(r.json()) == 1
    assert r.json()[0]["descricao"] == "Cinema"


async def test_remover_transacao_de_outro_usuario_da_404(client: AsyncClient, usuario_autenticado):
    headers_a, _ = usuario_autenticado

    # cria uma segunda usuária e uma transação dela
    await client.post(
        "/auth/registrar",
        json={"nome": "Outra", "email": "outra@example.com", "senha": "senhaSegura123"},
    )
    r = await client.post("/auth/login", json={"email": "outra@example.com", "senha": "senhaSegura123"})
    headers_b = {"Authorization": f"Bearer {r.json()['access_token']}"}

    r = await client.post("/categorias", json={"nome": "Outros", "tipo": "despesa"}, headers=headers_b)
    categoria_id = r.json()["id"]
    r = await client.post(
        "/transacoes",
        json={"categoria_id": categoria_id, "data_hora": "2026-06-10T10:00:00", "descricao": "Algo", "valor": "10.00"},
        headers=headers_b,
    )
    transacao_id = r.json()["id"]

    # usuária A tenta apagar a transação da usuária B
    r = await client.delete(f"/transacoes/{transacao_id}", headers=headers_a)
    assert r.status_code == 404
