import { useNavigate, useLocation } from "react-router-dom";

function FooterComponent() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const esV1 = pathname.startsWith("/v1");
  const esV2 = pathname.startsWith("/v2");
  const esV3 = !esV1 && !esV2;

  return (
    <footer className="petly-footer">
      <div className="container text-center">
        <p className="mb-1">
          © 2026 Petly. Todos los derechos reservados.
        </p>
        <small>
          Tu tienda para el cuidado de mascotas.
        </small>

        <div className="d-flex flex-wrap justify-content-center align-items-center gap-2 mt-3 pt-2 border-top border-light border-opacity-25">
          <span className="small me-1">Versiones:</span>
          <button
            type="button"
            className={`btn btn-sm ${esV1 ? "btn-warning fw-bold" : "btn-outline-light"}`}
            onClick={() => navigate("/v1")}
          >
            Versión 1
          </button>
          <button
            type="button"
            className={`btn btn-sm ${esV2 ? "btn-warning fw-bold" : "btn-outline-light"}`}
            onClick={() => navigate("/v2")}
          >
            Versión 2
          </button>
          <button
            type="button"
            className={`btn btn-sm ${esV3 ? "btn-light fw-bold" : "btn-outline-light"}`}
            onClick={() => navigate("/")}
          >
            Versión 3 (Actual)
          </button>
        </div>
      </div>
    </footer>
  );
}

export default FooterComponent;