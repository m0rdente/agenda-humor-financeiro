import asyncio
from datetime import date, datetime, timedelta

import httpx

from app.main import app


async def main():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Registro
        r = await client.post(
            "/auth/registrar",
            json={"nome": "Priscila Teste", "email": "priscila.teste@example.com", "senha": "senhaSegura123"},
        )
        print("registrar:", r.status_code)
        assert r.status_code == 201, r.text

        # 2. Login
        r = await client.post(
            "/auth/login", json={"email": "priscila.teste@example.com", "senha": "senhaSegura123"}
        )
        assert r.status_code == 200, r.text
        token = r.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        print("login: ok")

        # 3. Criar categoria customizada de despesa
        r = await client.post("/categorias", json={"nome": "Delivery", "tipo": "despesa"}, headers=headers)
        assert r.status_code == 201, r.text
        categoria_id = r.json()["id"]
        print("categoria criada:", categoria_id)

        # 4. Listar categorias (deve incluir a recém-criada)
        r = await client.get("/categorias", headers=headers)
        assert r.status_code == 200
        print("categorias visíveis:", [c["nome"] for c in r.json()])

        # 5. Lançar transações em dias/períodos diferentes
        hoje = date.today()
        r = await client.post(
            "/transacoes",
            json={
                "categoria_id": categoria_id,
                "data_hora": datetime.combine(hoje, datetime.min.time()).replace(hour=20).isoformat(),
                "descricao": "Pedido de comida",
                "valor": "89.90",
                "forma_pagamento": "pix",
            },
            headers=headers,
        )
        assert r.status_code == 201, r.text
        print("transação 1 criada")

        ontem = hoje - timedelta(days=1)
        r = await client.post(
            "/transacoes",
            json={
                "categoria_id": categoria_id,
                "data_hora": datetime.combine(ontem, datetime.min.time()).replace(hour=9).isoformat(),
                "descricao": "Mercado",
                "valor": "120.00",
            },
            headers=headers,
        )
        assert r.status_code == 201, r.text
        print("transação 2 criada")

        # 6. Registrar humor nos mesmos dias/períodos
        r = await client.post(
            "/humor",
            json={"data": hoje.isoformat(), "periodo": "noite", "categoria_humor": "ruim"},
            headers=headers,
        )
        assert r.status_code == 201, r.text
        print("humor 1 registrado")

        r = await client.post(
            "/humor",
            json={"data": ontem.isoformat(), "periodo": "manha", "categoria_humor": "otimo"},
            headers=headers,
        )
        assert r.status_code == 201, r.text
        print("humor 2 registrado")

        # 6b. Tentar duplicar humor no mesmo dia/período -> deve dar 409
        r = await client.post(
            "/humor",
            json={"data": hoje.isoformat(), "periodo": "noite", "categoria_humor": "bom"},
            headers=headers,
        )
        assert r.status_code == 409, r.text
        print("duplicidade de humor bloqueada corretamente (409)")

        # 7. Endpoint de correlação
        r = await client.get("/analise/correlacao-humor-gasto", headers=headers)
        assert r.status_code == 200, r.text
        print("correlação humor x gasto:", r.json())

        # 8. Orçamento mensal + status + alerta
        mes_atual = hoje.replace(day=1)
        r = await client.post(
            "/orcamentos",
            json={"mes_ano": mes_atual.isoformat(), "valor_limite": "150.00", "percentual_alerta": 80},
            headers=headers,
        )
        assert r.status_code == 201, r.text
        orcamento_id = r.json()["id"]
        print("orçamento criado:", orcamento_id)

        r = await client.get(f"/orcamentos/{orcamento_id}/status", headers=headers)
        assert r.status_code == 200, r.text
        print("status do orçamento:", r.json())

        r = await client.post(f"/orcamentos/{orcamento_id}/verificar-alerta", headers=headers)
        assert r.status_code == 200, r.text
        print("verificação de alerta:", r.json())

        # 9. Sem token -> deve dar 401
        r = await client.get("/transacoes")
        assert r.status_code == 401, r.text
        print("acesso sem token bloqueado corretamente (401)")

    print("\nTODOS OS TESTES DE PONTA A PONTA PASSARAM")


if __name__ == "__main__":
    asyncio.run(main())
