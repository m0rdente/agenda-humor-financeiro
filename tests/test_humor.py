from httpx import AsyncClient


async def test_registrar_humor(client: AsyncClient, usuario_autenticado):
    headers, _ = usuario_autenticado

    r = await client.post(
        "/humor",
        json={"data": "2026-06-10", "periodo": "manha", "categoria_humor": "bom"},
        headers=headers,
    )
    assert r.status_code == 201
    assert r.json()["categoria_humor"] == "bom"


async def test_humor_duplicado_no_mesmo_dia_e_periodo_da_conflito(client: AsyncClient, usuario_autenticado):
    headers, _ = usuario_autenticado

    payload = {"data": "2026-06-10", "periodo": "tarde", "categoria_humor": "neutro"}
    r1 = await client.post("/humor", json=payload, headers=headers)
    r2 = await client.post("/humor", json={**payload, "categoria_humor": "ruim"}, headers=headers)

    assert r1.status_code == 201
    assert r2.status_code == 409


async def test_humor_mesmo_dia_periodos_diferentes_e_permitido(client: AsyncClient, usuario_autenticado):
    headers, _ = usuario_autenticado

    r1 = await client.post(
        "/humor", json={"data": "2026-06-10", "periodo": "manha", "categoria_humor": "bom"}, headers=headers
    )
    r2 = await client.post(
        "/humor", json={"data": "2026-06-10", "periodo": "noite", "categoria_humor": "ruim"}, headers=headers
    )
    assert r1.status_code == 201
    assert r2.status_code == 201
