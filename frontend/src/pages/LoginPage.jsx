import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../api";

export default function LoginPage() {
  const [modo, setModo] = useState("entrar"); // 'entrar' | 'criar-conta'
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState(null);
  const [carregando, setCarregando] = useState(false);

  const { entrar, registrarENtrar } = useAuth();
  const navigate = useNavigate();

  async function aoSubmeter(evento) {
    evento.preventDefault();
    setErro(null);
    setCarregando(true);
    try {
      if (modo === "entrar") {
        await entrar(email, senha);
      } else {
        await registrarENtrar(nome, email, senha);
      }
      navigate("/");
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : "Não foi possível conectar à API.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <p className="login-eyebrow">Agenda de humor e gastos</p>
        <h1>{modo === "entrar" ? "Bem-vinda de volta" : "Criar sua conta"}</h1>
        <p className="login-subtitle">
          {modo === "entrar"
            ? "Entre para ver como seu humor tem se relacionado com seus gastos."
            : "Leva menos de um minuto. Sem cartão, sem complicação."}
        </p>

        <form onSubmit={aoSubmeter} className="login-form">
          {modo === "criar-conta" && (
            <label>
              Nome
              <input value={nome} onChange={(e) => setNome(e.target.value)} required minLength={2} />
            </label>
          )}
          <label>
            E-mail
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </label>
          <label>
            Senha
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
              minLength={8}
              autoComplete={modo === "entrar" ? "current-password" : "new-password"}
            />
          </label>

          {erro && <p className="login-erro">{erro}</p>}

          <button className="botao-primario" type="submit" disabled={carregando}>
            {carregando ? "Um momento…" : modo === "entrar" ? "Entrar" : "Criar conta"}
          </button>
        </form>

        <button
          className="login-troca-modo"
          type="button"
          onClick={() => {
            setModo(modo === "entrar" ? "criar-conta" : "entrar");
            setErro(null);
          }}
        >
          {modo === "entrar" ? "Ainda não tem conta? Criar uma" : "Já tem conta? Entrar"}
        </button>
      </div>
    </div>
  );
}
