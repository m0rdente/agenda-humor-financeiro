from httpx import AsyncClient


async def test_listar_orcamentos(client: AsyncClient, usuario_autenticado):
    headers, _ = usuario_autenticado

    await client.post(
        "/orcamentos",
        json={"mes_ano": "2026-06-01", "valor_limite": "500.00", "percentual_alerta": 80},
        headers=headers,
    )
    await client.post(
        "/orcamentos",
        json={"mes_ano": "2026-07-01", "valor_limite": "600.00", "percentual_alerta": 70},
        headers=headers,
    )

    r = await client.get("/orcamentos", headers=headers)
    assert r.status_code == 200
    meses = {o["mes_ano"] for o in r.json()}
    assert meses == {"2026-06-01", "2026-07-01"}
