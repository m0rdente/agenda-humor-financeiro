import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Layout({ children }) {
  const { email, sair } = useAuth();

  return (
    <div className="layout">
      <header className="topo">
        <div className="topo-marca">
          <LogoMarca />
          <span>Agenda de humor e gastos</span>
        </div>
        <nav className="topo-nav">
          <NavLink to="/" end className={({ isActive }) => (isActive ? "nav-ativo" : "")}>
            Hoje
          </NavLink>
          <NavLink to="/agenda" className={({ isActive }) => (isActive ? "nav-ativo" : "")}>
            Agenda
          </NavLink>
        </nav>
        <div className="topo-usuario">
          <span className="meta">{email}</span>
          <button className="link-discreto" onClick={sair}>
            Sair
          </button>
        </div>
      </header>
      <main className="conteudo">{children}</main>
    </div>
  );
}

function LogoMarca() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <path
        d="M3 11c2-5 5-7 8-7s6 2 8 7c-2 5-5 7-8 7s-6-2-8-7Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <circle cx="11" cy="11" r="2.4" fill="currentColor" />
    </svg>
  );
}
