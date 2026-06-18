from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import analise, auth, categorias, despesas_fixas, humor, orcamentos, receitas, transacoes

app = FastAPI(
    title="Agenda de Humor e Gastos",
    description="API que registra humor e gastos diários e analisa a correlação entre eles.",
    version="0.1.0",
)

# Em produção, restrinja allow_origins ao domínio real do frontend.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(categorias.router)
app.include_router(receitas.router)
app.include_router(despesas_fixas.router)
app.include_router(transacoes.router)
app.include_router(humor.router)
app.include_router(orcamentos.router)
app.include_router(analise.router)


@app.get("/", tags=["status"])
async def raiz():
    return {"status": "ok", "servico": "agenda-humor-financeiro"}
