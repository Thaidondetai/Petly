import { useEffect, useRef } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

// --- PETLY 3 (VERSIÓN FINAL / BASE) ---
import Home from "./pages/Home";
import Login from "./pages/Login";
import Contact from "./pages/Contact";
import Carro from "./pages/Carro";
import ProductPage from "./pages/ProductPage";
import ProfilePage from "./pages/Perfil";
import DashboardAdmin from "./pages/DashboardAdmin";
import AgregarProducto from "./pages/AgregarProducto";
import EditarEliminarProducto from "./pages/EditarEliminarProducto";
import AgregarCategoria from "./pages/AgregarCategoria";
import EditarEliminarCategoria from "./pages/EditarEliminarCategoria";
import EditarEliminarMarca from "./pages/EditarEliminarMarca";
import AgregarMarca from "./pages/AgregarMarca";
import { Checkout } from "./pages/Checkout";
import { ConfirmacionPago } from "./pages/ConfirmacionPago";
import { ProductoProvider } from "./context/ProductoContext";
import { CurrencyProvider } from "./context/CurrencyContext";

// --- PETLY 1 ---
import Home1 from "./Petly1/pages1/Home1";
import Login1 from "./Petly1/pages1/Login1";
import Contact1 from "./Petly1/pages1/Contact1";
import Carro1 from "./Petly1/pages1/Carro1";
import ProductPage1 from "./Petly1/pages1/ProductPage1";
import ProfilePage1 from "./Petly1/pages1/Perfil1";
import DashboardAdmin1 from "./Petly1/pages1/DashboardAdmin1";
import AgregarProducto1 from "./Petly1/pages1/AgregarProducto1";
import EditarEliminarProducto1 from "./Petly1/pages1/EditarEliminarProducto1";
import AgregarCategoria1 from "./Petly1/pages1/AgregarCategoria1";
import EditarEliminarCategoria1 from "./Petly1/pages1/EditarEliminarCategoria1";
import EditarEliminarMarca1 from "./Petly1/pages1/EditarEliminarMarca1";
import AgregarMarca1 from "./Petly1/pages1/AgregarMarca1";
import { ProductoProvider as ProductoProvider1 } from "./Petly1/context1/ProductoContext1";

// --- PETLY 2 ---
import Home2 from "./Petly2/pages2/Home2";
import Login2 from "./Petly2/pages2/Login2";
import Contact2 from "./Petly2/pages2/Contact2";
import Carro2 from "./Petly2/pages2/Carro2";
import ProductPage2 from "./Petly2/pages2/ProductPage2";
import ProfilePage2 from "./Petly2/pages2/Perfil2";
import DashboardAdmin2 from "./Petly2/pages2/DashboardAdmin2";
import AgregarProducto2 from "./Petly2/pages2/AgregarProducto2";
import EditarEliminarProducto2 from "./Petly2/pages2/EditarEliminarProducto2";
import AgregarCategoria2 from "./Petly2/pages2/AgregarCategoria2";
import EditarEliminarCategoria2 from "./Petly2/pages2/EditarEliminarCategoria2";
import EditarEliminarMarca2 from "./Petly2/pages2/EditarEliminarMarca2";
import AgregarMarca2 from "./Petly2/pages2/AgregarMarca2";
import { Checkout as Checkout2 } from "./Petly2/pages2/Checkout2";
import { ConfirmacionPago as ConfirmacionPago2 } from "./Petly2/pages2/ConfirmacionPago2";
import { ProductoProvider as ProductoProvider2 } from "./Petly2/context2/ProductoContext2";
import { CurrencyProvider as CurrencyProvider2 } from "./Petly2/context2/CurrencyContext2";

function RutaAdminProtegida({ children }) {
  const token = localStorage.getItem("access_token") || localStorage.getItem("id_token");

  if (!token) {
    return <Navigate to="/Login" replace />;
  }

  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    const groups = payload["cognito:groups"] || [];

    if (!groups.includes("admin")) {
      alert("Acceso denegado: Se requieren permisos de administrador.");
      return <Navigate to="/" replace />;
    }
  } catch (error) {
    console.error("Error validando permisos de acceso:", error);
    return <Navigate to="/Login" replace />;
  }

  return children;
}

function App() {
  const codeProcesado = useRef(false);

  useEffect(() => {
    const exchangeCodeForTokens = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const code = urlParams.get("code");

      if (!code || codeProcesado.current) return;
      codeProcesado.current = true;

      const domain = import.meta.env.VITE_COGNITO_DOMAIN;
      const clientId = import.meta.env.VITE_COGNITO_CLIENT_ID;
      const redirectUri = import.meta.env.VITE_COGNITO_REDIRECT_URI;

      const body = new URLSearchParams({
        grant_type: "authorization_code",
        client_id: clientId,
        code: code,
        redirect_uri: redirectUri,
      });

      try {
        const response = await fetch(`${domain}/oauth2/token`, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: body.toString(),
        });

        const data = await response.json();

        if (data.access_token) {
          localStorage.setItem("id_token", data.id_token);
          localStorage.setItem("access_token", data.access_token);

          window.history.replaceState({}, document.title, window.location.pathname);

          window.dispatchEvent(new Event("storage"));
        }
      } catch (error) {
        console.error("Error al intercambiar token con Cognito:", error);
      }
    };

    exchangeCodeForTokens();
  }, []);

  return (
    <CurrencyProvider>
      <ProductoProvider>
        <Routes>
          {/* ================= PETLY 3 (INICIO POR DEFECTO) ================= */}
          <Route path="/" element={<Home />} />
          <Route path="/Login" element={<Login />} />
          <Route path="/Carro" element={<Carro />} />
          <Route path="/Contacto" element={<Contact />} />
          <Route path="/Producto" element={<ProductPage />} />
          <Route path="/Perfil" element={<ProfilePage />} />
          <Route path="/Checkout" element={<Checkout />} />
          <Route path="/ConfirmacionPago" element={<ConfirmacionPago />} />

          <Route path="/DashboardAdmin" element={<RutaAdminProtegida><DashboardAdmin /></RutaAdminProtegida>} />
          <Route path="/AgregarProducto" element={<RutaAdminProtegida><AgregarProducto /></RutaAdminProtegida>} />
          <Route path="/EditarEliminarProducto" element={<RutaAdminProtegida><EditarEliminarProducto /></RutaAdminProtegida>} />
          <Route path="/AgregarCategoria" element={<RutaAdminProtegida><AgregarCategoria /></RutaAdminProtegida>} />
          <Route path="/EditarCategoria" element={<RutaAdminProtegida><EditarEliminarCategoria /></RutaAdminProtegida>} />
          <Route path="/AgregarMarca" element={<RutaAdminProtegida><AgregarMarca /></RutaAdminProtegida>} />
          <Route path="/EditarEliminarMarca" element={<RutaAdminProtegida><EditarEliminarMarca /></RutaAdminProtegida>} />

          {/* ================= PETLY 1 (/v1) ================= */}
          <Route path="/v1" element={<ProductoProvider1><Home1 /></ProductoProvider1>} />
          <Route path="/v1/Login" element={<ProductoProvider1><Login1 /></ProductoProvider1>} />
          <Route path="/v1/Carro" element={<ProductoProvider1><Carro1 /></ProductoProvider1>} />
          <Route path="/v1/Contacto" element={<ProductoProvider1><Contact1 /></ProductoProvider1>} />
          <Route path="/v1/Producto" element={<ProductoProvider1><ProductPage1 /></ProductoProvider1>} />
          <Route path="/v1/Perfil" element={<ProductoProvider1><ProfilePage1 /></ProductoProvider1>} />
          <Route path="/v1/DashboardAdmin" element={<RutaAdminProtegida><ProductoProvider1><DashboardAdmin1 /></ProductoProvider1></RutaAdminProtegida>} />
          <Route path="/v1/AgregarProducto" element={<RutaAdminProtegida><ProductoProvider1><AgregarProducto1 /></ProductoProvider1></RutaAdminProtegida>} />
          <Route path="/v1/EditarEliminarProducto" element={<RutaAdminProtegida><ProductoProvider1><EditarEliminarProducto1 /></ProductoProvider1></RutaAdminProtegida>} />
          <Route path="/v1/AgregarCategoria" element={<RutaAdminProtegida><ProductoProvider1><AgregarCategoria1 /></ProductoProvider1></RutaAdminProtegida>} />
          <Route path="/v1/EditarCategoria" element={<RutaAdminProtegida><ProductoProvider1><EditarEliminarCategoria1 /></ProductoProvider1></RutaAdminProtegida>} />
          <Route path="/v1/AgregarMarca" element={<RutaAdminProtegida><ProductoProvider1><AgregarMarca1 /></ProductoProvider1></RutaAdminProtegida>} />
          <Route path="/v1/EditarEliminarMarca" element={<RutaAdminProtegida><ProductoProvider1><EditarEliminarMarca1 /></ProductoProvider1></RutaAdminProtegida>} />

          {/* ================= PETLY 2 (/v2) ================= */}
          <Route path="/v2" element={<CurrencyProvider2><ProductoProvider2><Home2 /></ProductoProvider2></CurrencyProvider2>} />
          <Route path="/v2/Login" element={<CurrencyProvider2><ProductoProvider2><Login2 /></ProductoProvider2></CurrencyProvider2>} />
          <Route path="/v2/Carro" element={<CurrencyProvider2><ProductoProvider2><Carro2 /></ProductoProvider2></CurrencyProvider2>} />
          <Route path="/v2/Contacto" element={<CurrencyProvider2><ProductoProvider2><Contact2 /></ProductoProvider2></CurrencyProvider2>} />
          <Route path="/v2/Producto" element={<CurrencyProvider2><ProductoProvider2><ProductPage2 /></ProductoProvider2></CurrencyProvider2>} />
          <Route path="/v2/Perfil" element={<CurrencyProvider2><ProductoProvider2><ProfilePage2 /></ProductoProvider2></CurrencyProvider2>} />
          <Route path="/v2/Checkout" element={<CurrencyProvider2><ProductoProvider2><Checkout2 /></ProductoProvider2></CurrencyProvider2>} />
          <Route path="/v2/ConfirmacionPago" element={<CurrencyProvider2><ProductoProvider2><ConfirmacionPago2 /></ProductoProvider2></CurrencyProvider2>} />
          <Route path="/v2/DashboardAdmin" element={<RutaAdminProtegida><CurrencyProvider2><ProductoProvider2><DashboardAdmin2 /></ProductoProvider2></CurrencyProvider2></RutaAdminProtegida>} />
          <Route path="/v2/AgregarProducto" element={<RutaAdminProtegida><CurrencyProvider2><ProductoProvider2><AgregarProducto2 /></ProductoProvider2></CurrencyProvider2></RutaAdminProtegida>} />
          <Route path="/v2/EditarEliminarProducto" element={<RutaAdminProtegida><CurrencyProvider2><ProductoProvider2><EditarEliminarProducto2 /></ProductoProvider2></CurrencyProvider2></RutaAdminProtegida>} />
          <Route path="/v2/AgregarCategoria" element={<RutaAdminProtegida><CurrencyProvider2><ProductoProvider2><AgregarCategoria2 /></ProductoProvider2></CurrencyProvider2></RutaAdminProtegida>} />
          <Route path="/v2/EditarCategoria" element={<RutaAdminProtegida><CurrencyProvider2><ProductoProvider2><EditarEliminarCategoria2 /></ProductoProvider2></CurrencyProvider2></RutaAdminProtegida>} />
          <Route path="/v2/AgregarMarca" element={<RutaAdminProtegida><CurrencyProvider2><ProductoProvider2><AgregarMarca2 /></ProductoProvider2></CurrencyProvider2></RutaAdminProtegida>} />
          <Route path="/v2/EditarEliminarMarca" element={<RutaAdminProtegida><CurrencyProvider2><ProductoProvider2><EditarEliminarMarca2 /></ProductoProvider2></CurrencyProvider2></RutaAdminProtegida>} />
        </Routes>
      </ProductoProvider>
    </CurrencyProvider>
  );
}

export default App;