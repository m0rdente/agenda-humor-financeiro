from httpx import AsyncClient


async def test_categoria_duplicada_da_conflito_em_vez_de_quebrar(client: AsyncClient, usuario_autenticado):
    headers, _ = usuario_autenticado

    payload = {"nome": "Cartão de crédito", "tipo": "despesa"}
    r1 = await client.post("/categorias", json=payload, headers=headers)
    r2 = await client.post("/categorias", json=payload, headers=headers)

    assert r1.status_code == 201
    assert r2.status_code == 409
    assert "já tem uma categoria" in r2.json()["detail"]


async def test_remover_categoria_sem_uso(client: AsyncClient, usuario_autenticado):
    headers, _ = usuario_autenticado

    r = await client.post("/categorias", json={"nome": "Sem uso", "tipo": "despesa"}, headers=headers)
    categoria_id = r.json()["id"]

    r = await client.delete(f"/categorias/{categoria_id}", headers=headers)
    assert r.status_code == 204

    r = await client.get("/categorias", headers=headers)
    assert "Sem uso" not in [c["nome"] for c in r.json()]


async def test_remover_categoria_em_uso_da_conflito(client: AsyncClient, usuario_autenticado):
    headers, _ = usuario_autenticado

    r = await client.post("/categorias", json={"nome": "Com uso", "tipo": "despesa"}, headers=headers)
    categoria_id = r.json()["id"]

    r_transacao = await client.post(
        "/transacoes",
        json={"categoria_id": categoria_id, "data_hora": "2026-06-10T12:00:00Z", "descricao": "Teste", "valor": "10.00"},
        headers=headers,
    )
    assert r_transacao.status_code == 201, r_transacao.text

    r = await client.delete(f"/categorias/{categoria_id}", headers=headers)
    assert r.status_code == 409
    assert "não pode ser excluída" in r.json()["detail"]


async def test_remover_categoria_de_outro_usuario_da_404(client: AsyncClient, usuario_autenticado):
    headers_a, _ = usuario_autenticado

    await client.post(
        "/auth/registrar",
        json={"nome": "Outra", "email": "outra.cat@example.com", "senha": "senhaSegura123"},
    )
    r = await client.post("/auth/login", json={"email": "outra.cat@example.com", "senha": "senhaSegura123"})
    headers_b = {"Authorization": f"Bearer {r.json()['access_token']}"}

    r = await client.post("/categorias", json={"nome": "Da outra", "tipo": "despesa"}, headers=headers_b)
    categoria_id = r.json()["id"]

    r = await client.delete(f"/categorias/{categoria_id}", headers=headers_a)
    assert r.status_code == 404
