import { Navigate, Route, BrowserRouter, Routes } from "react-router-dom";
import "./App.css";
import { AuthProvider, useAuth } from "./context/AuthContext";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import AgendaPage from "./pages/AgendaPage";

function RotaPrivada({ children }) {
  const { token } = useAuth();
  return token ? children : <Navigate to="/login" replace />;
}

function RotaPublica({ children }) {
  const { token } = useAuth();
  return token ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={
              <RotaPublica>
                <LoginPage />
              </RotaPublica>
            }
          />
          <Route
            path="/"
            element={
              <RotaPrivada>
                <DashboardPage />
              </RotaPrivada>
            }
          />
          <Route
            path="/agenda"
            element={
              <RotaPrivada>
                <AgendaPage />
              </RotaPrivada>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
