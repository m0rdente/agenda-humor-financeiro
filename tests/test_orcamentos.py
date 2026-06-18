from httpx import AsyncClient


async def test_status_orcamento_dentro_do_limite(client: AsyncClient, usuario_autenticado):
    headers, _ = usuario_autenticado

    r = await client.post(
        "/orcamentos",
        json={"mes_ano": "2026-06-01", "valor_limite": "1000.00", "percentual_alerta": 80},
        headers=headers,
    )
    assert r.status_code == 201
    orcamento_id = r.json()["id"]

    r = await client.get(f"/orcamentos/{orcamento_id}/status", headers=headers)
    assert r.status_code == 200
    assert r.json()["status"] == "dentro_do_limite"
    assert r.json()["total_gasto"] == "0"


async def test_orcamento_duplicado_no_mesmo_mes_da_conflito(client: AsyncClient, usuario_autenticado):
    headers, _ = usuario_autenticado

    payload = {"mes_ano": "2026-07-01", "valor_limite": "500.00", "percentual_alerta": 80}
    r1 = await client.post("/orcamentos", json=payload, headers=headers)
    r2 = await client.post("/orcamentos", json=payload, headers=headers)

    assert r1.status_code == 201
    assert r2.status_code == 409


async def test_alerta_de_estouro_e_disparado_e_nao_duplicado(client: AsyncClient, usuario_autenticado):
    headers, _ = usuario_autenticado

    r = await client.post("/categorias", json={"nome": "Compras", "tipo": "despesa"}, headers=headers)
    categoria_id = r.json()["id"]

    r = await client.post(
        "/orcamentos",
        json={"mes_ano": "2026-06-01", "valor_limite": "100.00", "percentual_alerta": 80},
        headers=headers,
    )
    orcamento_id = r.json()["id"]

    await client.post(
        "/transacoes",
        json={"categoria_id": categoria_id, "data_hora": "2026-06-05T12:00:00", "descricao": "Compra grande", "valor": "150.00"},
        headers=headers,
    )

    r = await client.post(f"/orcamentos/{orcamento_id}/verificar-alerta", headers=headers)
    assert r.status_code == 200
    assert r.json()["alerta_disparado"] is True
    assert r.json()["tipo"] == "estouro"

    # uma segunda chamada não deve duplicar o alerta de estouro no mesmo mês
    r2 = await client.post(f"/orcamentos/{orcamento_id}/verificar-alerta", headers=headers)
    assert r2.status_code == 200
    assert r2.json()["alerta_disparado"] is False
