import { useState, useEffect, useContext } from "react";
import { Container, Row, Col, Button } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import NavComponent from "../components/NavComp";
import FooterComponent from "../components/FooterComp";
import { ProductoContext } from "../context/ProductoContext";
import { useCurrency } from "../context/CurrencyContext";
import { DEFAULT_IMAGE, handleImageError } from "../utils/constants";
import { useTranslation } from "react-i18next";
import {
  obtenerPedidosUsuarioSag,
  pagarPedidoValidado,
} from "../utils/pedidoutil";

const getAuthHeaders = () => {
  const token = localStorage.getItem("access_token") || localStorage.getItem("id_token");
  return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
};

const esEstadoValidado = (estado = "") => {
  const est = String(estado).toUpperCase();
  return (
    est === "VALIDADO" ||
    est === "VALIDADO_SAG" ||
    est === "APROBADO" ||
    est === "LISTO_PARA_PAGO"
  );
};

function Carro() {
  const { t } = useTranslation();
  const { formatPrice } = useCurrency();
  const [carritoDetallado, setCarritoDetallado] = useState([]);
  const [total, setTotal] = useState(0);
  const [procesandoId, setProcesandoId] = useState(null);
  const [ordenesSag, setOrdenesSag] = useState([]);
  const navigate = useNavigate();
    // ----------------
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

  const cargarOrdenesSag = async () => {
    const lista = await obtenerPedidosUsuarioSag();
    setOrdenesSag(lista);
  };

  const actualizarCarrito = async () => {
    const carrito = leerCarrito();
    if (carrito.length === 0) {
      setCarritoDetallado([]);
      setTotal(0);
      return;
    }

    const BFF_URL =
      import.meta.env.VITE_BFF_URL || "https://jbwthrmbj2.execute-api.us-east-1.amazonaws.com";
    const carritoValido = [];
    let huboEliminados = false;

    for (const item of carrito) {
      const idProd = item.idProducto || item.id;
      try {
        const res = await axios.get(
          `${BFF_URL}/api/bff/productos/${idProd}/detalle`,
          getAuthHeaders()
        );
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
    setTotal(detallado.reduce((acc, p) => acc + p.subtotal, 0));
  };

  useEffect(() => {
    Promise.all([actualizarCarrito(), cargarOrdenesSag()]);
  }, []);

  const cambiarCantidad = (idProducto, nuevaCantidad) => {
    if (nuevaCantidad < 1) return;

    const carrito = leerCarrito();
    const productoActual = carrito.find((p) => (p.idProducto || p.id) === idProducto);
    const stockMax = productoActual?.stock ?? productoActual?.stockDisponible;

    if (productoActual && stockMax != null && nuevaCantidad > stockMax) {
      alert(`${t("max_stock_reached")} ${stockMax}.`);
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

  const handlePagarOrden = async (orden) => {
    const idPed = orden?.idPedido ?? orden?.id;
    setProcesandoId(idPed);
    try {
      await pagarPedidoValidado(orden);
    } catch (err) {
      alert(err?.response?.data?.mensaje || err.message || "No se pudo iniciar el pago.");
    } finally {
      setProcesandoId(null);
    }
  };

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

          <Row className="g-4 align-items-start">
            <Col lg={ordenesSag.length > 0 ? 8 : 12}>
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
                      <div
                        key={id}
                        className="card p-3 mb-3 border-0 shadow-sm"
                        style={{ borderRadius: "12px" }}
                      >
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
                              <h5 className="mb-1 fw-bold fs-6">
                                {item.nombreProducto || item.nom_prod}
                              </h5>
                              <p className="text-muted small mb-1">{formatPrice(item.precio)}</p>
                              <strong className="text-danger small">
                                {t("subtotal_label")}: {formatPrice(item.subtotal)}
                              </strong>
                            </div>
                          </div>

                          <div className="d-flex align-items-center justify-content-between justify-content-sm-end gap-3">
                            <div className="cantidad-selector m-0">
                              <button
                                type="button"
                                onClick={() => cambiarCantidad(id, item.cantidad - 1)}
                              >
                                −
                              </button>
                              <input type="number" value={item.cantidad} readOnly />
                              <button
                                type="button"
                                onClick={() => cambiarCantidad(id, item.cantidad + 1)}
                              >
                                +
                              </button>
                            </div>

                            <Button
                              variant="outline-danger"
                              size="sm"
                              onClick={() => eliminarProducto(id)}
                            >
                              {t("delete")}
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  <div
                    className="card p-4 mt-4 border-0 shadow-sm d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3"
                    style={{ borderRadius: "12px" }}
                  >
                    <h3 className="petly-title fs-4 mb-0">
                      {t("total_label")}: {formatPrice(total)}
                    </h3>

                    <Button className="petly-btn" onClick={comprar} disabled={procesandoId !== null}>
                      {t("buy_btn")}
                    </Button>
                  </div>
                </>
              )}

              <div className="mt-3">
                <Button className="petly-btn-outline" onClick={() => navigate("/")}>
                  {t("back_home")}
                </Button>
              </div>
            </Col>

            {ordenesSag.length > 0 && (
              <Col lg={4}>
                <div className="card p-4 border-0 shadow-sm" style={{ borderRadius: "12px" }}>
                  <h5 className="petly-title fs-6 mb-1">Solicitudes / Compras SAG</h5>
                  <p className="text-muted small mb-3">
                    Aparte de tu carro activo para seguir comprando con normalidad.
                  </p>

                  {ordenesSag.map((orden) => {
                    const idPed = orden.idPedido ?? orden.id;
                    const validada = esEstadoValidado(orden.estado);
                    const monto = orden.montoTotal ?? orden.monto ?? 0;

                    return (
                      <div key={idPed} className="border rounded-3 p-3 mb-3 bg-light">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <strong className="small">Pedido #{idPed}</strong>
                          <span
                            className={`badge ${
                              validada ? "bg-success" : "bg-warning text-dark"
                            }`}
                          >
                            {validada ? "VALIDADO" : "PENDIENTE VALIDACIÓN"}
                          </span>
                        </div>
                        <div className="fw-bold small mb-2">{formatPrice(monto)}</div>

                        {validada ? (
                          <Button
                            variant="success"
                            size="sm"
                            className="w-100 fw-bold"
                            disabled={procesandoId === idPed}
                            onClick={() => handlePagarOrden(orden)}
                          >
                            {procesandoId === idPed ? t("processing_btn") : "Pagar con Webpay"}
                          </Button>
                        ) : (
                          <small className="text-muted d-block">
                            Tu compra está pendiente de validación SAG.
                          </small>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Col>
            )}
          </Row>
        </Container>
      </main>
      <FooterComponent />
    </>
  );
}

export default Carro;