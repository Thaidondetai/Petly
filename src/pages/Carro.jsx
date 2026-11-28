import { useState, useEffect, useContext } from "react";
import { Container, Button } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import NavComponent from "../components/NavComp";
import FooterComponent from "../components/FooterComp";
import { ProductoContext } from "../context/ProductoContext";
import { useCurrency } from "../context/CurrencyContext";
import { DEFAULT_IMAGE, handleImageError } from "../utils/constants";
import { useTranslation } from "react-i18next";
import {
  getIdUsuario,
  obtenerPedidoPendienteLocal,
  consultarEstadoPedidoPendiente,
  pagarPedidoValidado,
} from "../utils/pedidoutil";

const getAuthHeaders = () => {
  const token = localStorage.getItem("access_token") || localStorage.getItem("id_token");
  return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
};

const esEstadoValidado = (estado = "") => {
  const est = String(estado).toUpperCase();
  return est === "VALIDADO" || est === "VALIDADO_SAG" || est === "APROBADO" || est === "LISTO_PARA_PAGO";
};

function Carro() {
  const { t } = useTranslation();
  const { formatPrice } = useCurrency();
  const [carritoDetallado, setCarritoDetallado] = useState([]);
  const [total, setTotal] = useState(0);
  const [procesando, setProcesando] = useState(false);
  const [pedidoPendiente, setPedidoPendiente] = useState(null);
  const navigate = useNavigate();
  // ----
  // eslint-disable-next-line no-unused-vars
  // ----
  const { cargarProductos } = useContext(ProductoContext);

  const leerCarrito = () => {
    try {
      const data = localStorage.getItem("carro");
      const parsed = JSON.parse(data) || [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const guardarCarrito = (items) => {
    localStorage.setItem("carro", JSON.stringify(items));
  };

  const cargarEstadoValidacion = async () => {
    const idUsuario = getIdUsuario();
    const localPedido = obtenerPedidoPendienteLocal(idUsuario);
    if (localPedido) {
      setPedidoPendiente(localPedido);
    }
    const actualizado = await consultarEstadoPedidoPendiente(localPedido);
    if (actualizado) {
      setPedidoPendiente(actualizado);
    }
  };

  const actualizarCarrito = async () => {
    const carrito = leerCarrito();
    if (carrito.length === 0) {
      setCarritoDetallado([]);
      setTotal(0);
      return;
    }

    const BFF_URL = import.meta.env.VITE_BFF_URL || "https://jbwthrmbj2.execute-api.us-east-1.amazonaws.com";
    const carritoValido = [];
    let huboEliminados = false;

    for (const item of carrito) {
      const idProd = item.idProducto || item.id;
      try {
        const res = await axios.get(`${BFF_URL}/api/bff/productos/${idProd}/detalle`, getAuthHeaders());
        if (res.data && (res.data.idProducto || res.data.id)) {
          carritoValido.push({
            ...item,
            ...res.data,
            requiereSag:
              res.data.requiereSag ||
              res.data.requiere_sag ||
              parseInt(res.data.idEspecie || res.data.id_especie, 10) === 3,
          });
        } else {
          huboEliminados = true;
        }
      } catch {
        huboEliminados = true;
      }
    }

    if (huboEliminados) {
      alert(t("removed_unavailable_items"));
      guardarCarrito(carritoValido);
    }

    const detallado = carritoValido.map((item) => ({
      ...item,
      subtotal: (item.precio || 0) * (item.cantidad || 1),
    }));

    setCarritoDetallado(detallado);
    const totalCalc = detallado.reduce((acc, p) => acc + p.subtotal, 0);
    setTotal(totalCalc);
  };

  useEffect(() => {
    const cargar = async () => {
      await Promise.all([actualizarCarrito(), cargarEstadoValidacion()]);
    };
    cargar();
  }, []);

  const cambiarCantidad = (idProducto, nuevaCantidad) => {
    if (nuevaCantidad < 1) return;

    const carrito = leerCarrito();
    const productoActual = carrito.find((p) => (p.idProducto || p.id) === idProducto);

    if (productoActual && nuevaCantidad > productoActual.stockDisponible) {
      alert(`${t("max_stock_reached")} ${productoActual.stockDisponible}.`);
      return;
    }

    const actualizado = carrito.map((item) =>
      (item.idProducto || item.id) === idProducto ? { ...item, cantidad: nuevaCantidad } : item
    );
    guardarCarrito(actualizado);

    const detallado = actualizado.map((item) => ({
      ...item,
      subtotal: (item.precio || 0) * item.cantidad,
    }));
    setCarritoDetallado(detallado);
    setTotal(detallado.reduce((acc, p) => acc + p.subtotal, 0));
  };

  const eliminarProducto = (idProducto) => {
    const carrito = leerCarrito().filter((item) => (item.idProducto || item.id) !== idProducto);
    guardarCarrito(carrito);

    const detallado = carrito.map((item) => ({
      ...item,
      subtotal: (item.precio || 0) * item.cantidad,
    }));
    setCarritoDetallado(detallado);
    setTotal(detallado.reduce((acc, p) => acc + p.subtotal, 0));
  };

  const comprar = () => {
    if (carritoDetallado.length === 0) {
      alert(t("empty_cart_alert"));
      return;
    }

    const token = localStorage.getItem("access_token") || localStorage.getItem("id_token");
    if (!token) {
      alert(t("login_required_buy"));
      navigate("/Login");
      return;
    }

    navigate("/Checkout");
  };

  const handleIrAPagoValidado = async () => {
    if (!pedidoPendiente) return;
    setProcesando(true);
    try {
      await pagarPedidoValidado(pedidoPendiente);
    } catch (err) {
      alert(err?.response?.data?.mensaje || err.message || "No se pudo iniciar el pago.");
    } finally {
      setProcesando(false);
    }
  };

  const estaValidado = pedidoPendiente && esEstadoValidado(pedidoPendiente.estado);

  return (
    <>
      <NavComponent />
      <main className="petly-simple-page py-5">
        <Container>
          <div className="mb-4">
            <span className="section-label">PETLY</span>
            <h1 className="petly-title mb-1">{t("your_cart_title")}</h1>
            <p className="petly-subtitle">{t("your_cart_subtitle")}</p>
          </div>

          {/* ---- */}
          {pedidoPendiente && (
            <div
              className={`alert ${
                estaValidado ? "alert-success" : "alert-warning"
              } d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4 shadow-sm`}
            >
              <div>
                {estaValidado ? (
                  <>
                    <strong>🎉 ¡Tu solicitud SAG del pedido #{pedidoPendiente.idPedido} fue aprobada!</strong>
                    <div className="small">
                      Ya puedes pagar tu orden validada por{" "}
                      <strong>{formatPrice(pedidoPendiente.monto || 0)}</strong>.
                    </div>
                  </>
                ) : (
                  <>
                    <strong>⏳ Pedido #{pedidoPendiente.idPedido} en validación SAG</strong>
                    <div className="small">
                      El administrador aún está revisando tu certificado SAG. Te avisaremos aquí cuando esté listo para pagar.
                    </div>
                  </>
                )}
              </div>

              {estaValidado && (
                <Button
                  variant="success"
                  className="fw-bold px-4"
                  onClick={handleIrAPagoValidado}
                  disabled={procesando}
                >
                  {procesando ? t("processing_btn") : "💳 Pagar orden validada ahora"}
                </Button>
              )}
            </div>
          )}
          {/* ---- */}

          {carritoDetallado.length === 0 ? (
            <div className="card text-center p-5 border-0 shadow-sm" style={{ borderRadius: "12px" }}>
              <p className="petly-subtitle mb-3">{t("empty_cart_msg")}</p>
              <div>
                <Button className="petly-btn" onClick={() => navigate("/")}>
                  {t("view_products_btn")}
                </Button>
              </div>
            </div>
          ) : (
            <>
              {carritoDetallado.map((item) => {
                const id = item.idProducto || item.id;
                return (
                  <div key={id} className="card p-3 mb-3 border-0 shadow-sm" style={{ borderRadius: "12px" }}>
                    <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3">
                      <div className="d-flex align-items-center gap-3">
                        <img
                          src={item.urlImagen || item.url_imagen || DEFAULT_IMAGE}
                          alt={item.nombreProducto || item.nom_prod}
                          className="admin-prod-thumb"
                          style={{ width: "70px", height: "70px" }}
                          onError={handleImageError}
                        />
                        <div>
                          <h5 className="mb-1 fw-bold fs-6">{item.nombreProducto || item.nom_prod}</h5>
                          <p className="text-muted small mb-1">{formatPrice(item.precio)}</p>
                          <strong className="text-danger small">
                            {t("subtotal_label")}: {formatPrice(item.subtotal)}
                          </strong>
                        </div>
                      </div>

                      <div className="d-flex align-items-center justify-content-between justify-content-sm-end gap-3">
                        <div className="cantidad-selector m-0">
                          <button type="button" onClick={() => cambiarCantidad(id, item.cantidad - 1)}>−</button>
                          <input type="number" value={item.cantidad} readOnly />
                          <button type="button" onClick={() => cambiarCantidad(id, item.cantidad + 1)}>+</button>
                        </div>

                        <Button variant="outline-danger" size="sm" onClick={() => eliminarProducto(id)}>
                          {t("delete")}
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="card p-4 mt-4 border-0 shadow-sm d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3" style={{ borderRadius: "12px" }}>
                <h3 className="petly-title fs-4 mb-0">{t("total_label")}: {formatPrice(total)}</h3>

                <div className="d-flex flex-wrap align-items-center gap-2">
                  {pedidoPendiente && (
                    estaValidado ? (
                      <Button
                        variant="success"
                        size="sm"
                        className="fw-semibold"
                        onClick={handleIrAPagoValidado}
                        disabled={procesando}
                      >
                        {procesando ? t("processing_btn") : "Validado"}
                      </Button>
                    ) : (
                      <Button
                        variant="warning"
                        size="sm"
                        className="fw-semibold text-dark"
                        disabled
                      >
                        Validación pendiente
                      </Button>
                    )
                  )}

                  <Button className="petly-btn" onClick={comprar} disabled={procesando}>
                    {procesando ? t("processing_btn") : t("buy_btn")}
                  </Button>
                </div>
              </div>

              <div className="mt-3">
                <Button className="petly-btn-outline" onClick={() => navigate("/")}>
                  {t("back_home")}
                </Button>
              </div>
            </>
          )}
        </Container>
      </main>
      <FooterComponent />
    </>
  );
}

export default Carro;