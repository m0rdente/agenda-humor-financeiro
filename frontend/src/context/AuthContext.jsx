import { createContext, useContext, useState, useCallback } from "react";
import * as api from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [email, setEmail] = useState(() => localStorage.getItem("email"));

  const entrar = useCallback(async (emailInformado, senha) => {
    const resposta = await api.login(emailInformado, senha);
    localStorage.setItem("token", resposta.access_token);
    localStorage.setItem("email", emailInformado);
    setToken(resposta.access_token);
    setEmail(emailInformado);
  }, []);

  const registrarENtrar = useCallback(
    async (nome, emailInformado, senha) => {
      await api.registrar(nome, emailInformado, senha);
      await entrar(emailInformado, senha);
    },
    [entrar]
  );

  const sair = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("email");
    setToken(null);
    setEmail(null);
  }, []);

  return (
    <AuthContext.Provider value={{ token, email, entrar, registrarENtrar, sair }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error("useAuth precisa estar dentro de um AuthProvider");
  return contexto;
}
