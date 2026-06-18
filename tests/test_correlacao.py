from httpx import AsyncClient


async def _criar_transacao(client, headers, categoria_id, data_hora, valor):
    r = await client.post(
        "/transacoes",
        json={"categoria_id": categoria_id, "data_hora": data_hora, "descricao": "teste", "valor": valor},
        headers=headers,
    )
    assert r.status_code == 201


async def test_correlacao_com_poucos_dados_retorna_aviso(client: AsyncClient, usuario_autenticado):
    headers, _ = usuario_autenticado

    r = await client.get("/analise/correlacao-humor-gasto", headers=headers)
    assert r.status_code == 200
    corpo = r.json()
    assert corpo["pontos"] == []
    assert corpo["correlacao"] is None


async def test_correlacao_positiva_humor_alto_gasto_alto(client: AsyncClient, usuario_autenticado):
    headers, _ = usuario_autenticado

    r = await client.post("/categorias", json={"nome": "Lazer", "tipo": "despesa"}, headers=headers)
    categoria_id = r.json()["id"]

    # dia 1: humor ótimo + gasto alto à noite
    await client.post(
        "/humor", json={"data": "2026-06-01", "periodo": "noite", "categoria_humor": "otimo"}, headers=headers
    )
    await _criar_transacao(client, headers, categoria_id, "2026-06-01T20:00:00", "300.00")

    # dia 2: humor péssimo + gasto baixo à noite
    await client.post(
        "/humor", json={"data": "2026-06-02", "periodo": "noite", "categoria_humor": "pessimo"}, headers=headers
    )
    await _criar_transacao(client, headers, categoria_id, "2026-06-02T20:00:00", "10.00")

    r = await client.get(
        "/analise/correlacao-humor-gasto",
        params={"data_inicio": "2026-06-01", "data_fim": "2026-06-02"},
        headers=headers,
    )
    assert r.status_code == 200
    corpo = r.json()
    assert len(corpo["pontos"]) == 2
    assert corpo["correlacao"] == 1.0
    assert "MAIS gastos" in corpo["interpretacao"]
