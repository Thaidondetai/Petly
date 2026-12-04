import { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import { ProductoContext } from "../context1/ProductoContext1";

export default function AgregarCategoria() {
  const [nombreCategoria, setNombreCategoria] = useState("");
  const [cargando, setCargando] = useState(false);

  const navigate = useNavigate();
  const { agregarCategoria } = useContext(ProductoContext);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!nombreCategoria.trim()) {
      alert("Por favor ingresa un nombre para la categoría.");
      return;
    }

    setCargando(true);

    const nuevaCategoria = {
      nombreCategoria: nombreCategoria.trim(),
    };

    try {
      await agregarCategoria(nuevaCategoria);
      alert("¡Categoría agregada correctamente!");
      
      setNombreCategoria("");
      navigate("/v1/DashboardAdmin");
    } catch (err) {
      console.error("Error al agregar categoría:", err);
      alert("Hubo un error al agregar la categoría. Revisa la consola.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="petly-simple-page min-vh-100 py-5">
      <div className="container d-flex justify-content-center">
        <div className="login-container" style={{ maxWidth: "480px", width: "100%" }}>
          <span className="section-label">CATÁLOGO</span>
          <h2 className="petly-title mb-1 fs-3">Nueva Categoría 🏷️</h2>
          <p className="petly-subtitle mb-4">Ingresa el nombre para clasificar tus productos</p>

          <form onSubmit={handleSubmit} className="text-start">
            <div className="mb-4">
              <label className="form-label small fw-semibold">Nombre de la categoría</label>
              <input
                type="text"
                className="form-control"
                placeholder="Ej. Alimentos, Juguetes, Higiene..."
                value={nombreCategoria}
                onChange={(e) => setNombreCategoria(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="d-flex gap-3">
              <button
                type="submit"
                className="petly-btn w-50"
                disabled={cargando}
              >
                {cargando ? "Guardando..." : "Agregar"}
              </button>

              <button
                type="button"
                className="petly-btn-outline w-50"
                onClick={() => navigate("/v1/DashboardAdmin")}
              >
                Volver
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}