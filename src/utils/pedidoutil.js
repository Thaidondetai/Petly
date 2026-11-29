import axios from "axios";

const getAuthHeaders = () => {
  const token = localStorage.getItem("access_token") || localStorage.getItem("id_token");
  return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
};

const BFF_URL =
  import.meta.env.VITE_BFF_URL || "https://jbwthrmbj2.execute-api.us-east-1.amazonaws.com";

const CLAVE_PEDIDO_PENDIENTE = "petly_pedido_pendiente_sag";
const CLAVE_NOTIF_DESCARTADAS = "petly_notificaciones_sag_descartadas";

const parseJwtPayload = () => {
  try {
    const token = localStorage.getItem("id_token") || localStorage.getItem("access_token");
    if (!token) return null;
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
};

export const getIdUsuario = () => {
  const payload = parseJwtPayload();
  if (!payload) return "GUEST";
  return payload.sub || payload.email || "GUEST";
};

export const getIdsUsuarioCandidatos = () => {
  const payload = parseJwtPayload();
  if (!payload) return [];
  return [...new Set([payload.sub, payload.email].filter(Boolean))];
};

const itemRequiereSag = (item) =>
  Boolean(
    item.requiereSag ||
      item.requiere_sag ||
      parseInt(item.idEspecie ?? item.id_especie ?? item.especieId, 10) === 3
  );

const esEstadoSagRelevante = (estado = "") => {
  const est = String(estado).toUpperCase();
  return (
    est === "PENDIENTE_VALIDACION_SAG" ||
    est === "VALIDADO" ||
    est === "VALIDADO_SAG" ||
    est === "APROBADO" ||
    est === "LISTO_PARA_PAGO"
  );
};

export const guardarPedidoPendienteLocal = (pedidoData) => {
  try {
    const idUsuario = pedidoData?.idUsuario || getIdUsuario();
    const payload = {
      ...pedidoData,
      idUsuario,
      actualizadoEn: new Date().toISOString(),
    };
    localStorage.setItem(CLAVE_PEDIDO_PENDIENTE, JSON.stringify(payload));
    if (pedidoData?.idPedido != null && pedidoData?.idPedido !== "") {
      sessionStorage.setItem("idPedidoPendiente", String(pedidoData.idPedido));
      localStorage.setItem("idPedidoPendiente", String(pedidoData.idPedido));
    }
  } catch (e) {
    console.error("Error guardando pedido pendiente local:", e);
  }
};

export const obtenerPedidoPendienteLocal = (idUsuarioActual = getIdUsuario()) => {
  try {
    const raw = localStorage.getItem(CLAVE_PEDIDO_PENDIENTE);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const candidatos = getIdsUsuarioCandidatos();
    if (
      parsed?.idUsuario &&
      idUsuarioActual &&
      parsed.idUsuario !== idUsuarioActual &&
      !candidatos.includes(parsed.idUsuario)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

export const limpiarPedidoPendienteLocal = () => {
  try {
    localStorage.removeItem(CLAVE_PEDIDO_PENDIENTE);
    sessionStorage.removeItem("idPedidoPendiente");
    localStorage.removeItem("idPedidoPendiente");
  } catch (e) {
    console.error("Error limpiando pedido pendiente local:", e);
  }
};

export const obtenerPedidosUsuarioSag = async () => {
  const candidatos = getIdsUsuarioCandidatos();
  if (candidatos.length === 0) return [];

  for (const idCandidato of candidatos) {
    try {
      const res = await axios.get(
        `${BFF_URL}/api/bff/pedidos/usuario/${encodeURIComponent(idCandidato)}`,
        getAuthHeaders()
      );
      const lista = Array.isArray(res.data) ? res.data : [];
      const sag = lista.filter((p) => esEstadoSagRelevante(p?.estado));
      if (sag.length > 0) {
        return sag;
      }
    } catch {
    // ----------------
    }
  }

  const local = obtenerPedidoPendienteLocal(candidatos[0]);
  return local && esEstadoSagRelevante(local.estado) ? [local] : [];
};

export const consultarEstadoPedidoPendiente = async (pedidoActual) => {
  const idUsuario = getIdUsuario();
  const basePedido = pedidoActual || obtenerPedidoPendienteLocal(idUsuario);

  try {
    const lista = await obtenerPedidosUsuarioSag();
    if (lista.length > 0) {
      const elegido = basePedido?.idPedido
        ? lista.find((p) => String(p.idPedido ?? p.id) === String(basePedido.idPedido)) || lista[0]
        : lista[0];

      const normalizado = {
        ...basePedido,
        ...elegido,
        idPedido: elegido.idPedido ?? elegido.id ?? basePedido?.idPedido,
        estado: elegido.estado || basePedido?.estado || "PENDIENTE_VALIDACION_SAG",
        monto: elegido.montoTotal ?? elegido.monto ?? basePedido?.monto ?? 0,
      };
      guardarPedidoPendienteLocal(normalizado);
      return normalizado;
    }
  } catch {
    // ----------------
  }

  return basePedido;
};

export const obtenerNotificacionesDescartadas = (idUsuario = getIdUsuario()) => {
  try {
    const raw = localStorage.getItem(CLAVE_NOTIF_DESCARTADAS);
    const parsed = raw ? JSON.parse(raw) : {};
    const candidatos = [...new Set([idUsuario, ...getIdsUsuarioCandidatos()].filter(Boolean))];
    return candidatos.flatMap((key) => (Array.isArray(parsed[key]) ? parsed[key] : []));
  } catch {
    return [];
  }
};

export const descartarNotificacionPedido = (idPedido, idUsuario = getIdUsuario()) => {
  try {
    const raw = localStorage.getItem(CLAVE_NOTIF_DESCARTADAS);
    const parsed = raw ? JSON.parse(raw) : {};
    const actuales = Array.isArray(parsed[idUsuario]) ? parsed[idUsuario] : [];
    const clave = String(idPedido);
    if (!actuales.includes(clave)) {
      parsed[idUsuario] = [...actuales, clave];
      localStorage.setItem(CLAVE_NOTIF_DESCARTADAS, JSON.stringify(parsed));
    }
  } catch (e) {
    console.error("Error descartando notificación:", e);
  }
};

const redirigirAWebpay = (url, token) => {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = url;

  const input = document.createElement("input");
  input.type = "hidden";
  input.name = "token_ws";
  input.value = token;

  form.appendChild(input);
  document.body.appendChild(form);
  form.submit();
};

export const pagarPedidoValidado = async (pedido) => {
  const idPedido = pedido?.idPedido ?? pedido?.id_pedido ?? pedido?.id;
  if (!idPedido) {
    throw new Error("No se encontró el identificador del pedido validado.");
  }

  const response = await axios.post(
    `${BFF_URL}/api/bff/pedidos/${idPedido}/iniciar-pago`,
    {
      idPedido,
      idUsuario: pedido.idUsuario || getIdUsuario(),
      monto:
        pedido.montoTotal ?? pedido.monto
          ? Math.round(pedido.montoTotal ?? pedido.monto)
          : undefined,
      metodoPago: "WEBPAY",
    },
    getAuthHeaders()
  );

  const data = response.data;
  const urlPasarela = data?.url || data?.urlWebpay || data?.url_pago;
  const tokenPasarela = data?.token || data?.tokenWebpay || data?.token_ws;

  if (!urlPasarela || !tokenPasarela) {
    throw new Error("No se recibió respuesta válida de la pasarela de pago.");
  }

  sessionStorage.setItem("idPedidoPendiente", String(idPedido));
  localStorage.setItem("idPedidoPendiente", String(idPedido));
  redirigirAWebpay(urlPasarela, tokenPasarela);
};

export const procesarPagoWebpay = async (carrito, totalCalculado, datosEnvio) => {
  const { permisoSag, direccionCompleta, indicacionesAdicionales, ...resto } = datosEnvio;
  const idUsuario = getIdUsuario();
  const montoRedondeado = Math.round(totalCalculado);
  const envioNormalizado = {
    ...resto,
    direccion: direccionCompleta,
    indicaciones: indicacionesAdicionales || null,
  };

  const payload = {
    idUsuario,
    monto: montoRedondeado,
    metodoPago: "WEBPAY",
    envio: envioNormalizado,
    detalles: carrito.map((item) => ({
      idProducto: item.idProducto || item.id,
      nombreProducto: item.nombreProducto || item.nom_prod,
      cantidad: item.cantidad,
      precioUnitario: item.precio,
      requiereSag: itemRequiereSag(item),
    })),
    certificadoSag: permisoSag
      ? { numeroRegistroSag: String(permisoSag), urlDocumento: null }
      : null,
  };

  const response = await axios.post(
    `${BFF_URL}/api/bff/pedidos/iniciar-pago`,
    payload,
    getAuthHeaders()
  );

  const data = response.data;
  const urlPasarela = data?.url || data?.urlWebpay || data?.url_pago;
  const tokenPasarela = data?.token || data?.tokenWebpay || data?.token_ws;
  const idPedidoCreado = data?.idPedido ?? data?.id_pedido ?? data?.id ?? null;

  if (idPedidoCreado != null && idPedidoCreado !== "") {
    guardarPedidoPendienteLocal({
      idPedido: idPedidoCreado,
      idUsuario,
      monto: montoRedondeado,
      montoTotal: montoRedondeado,
      estado: data?.estado || "PENDIENTE_VALIDACION_SAG",
      envio: envioNormalizado,
      requiereSag: Boolean(permisoSag),
    });
  }

  if (urlPasarela && tokenPasarela) {
    redirigirAWebpay(urlPasarela, tokenPasarela);
    return;
  }

  if (data?.estado === "PENDIENTE_VALIDACION_SAG" || data?.estado === "PENDIENTE") {
    guardarPedidoPendienteLocal({
      idPedido: idPedidoCreado ?? `TMP-${Date.now()}`,
      idUsuario,
      monto: montoRedondeado,
      montoTotal: montoRedondeado,
      estado: "PENDIENTE_VALIDACION_SAG",
      envio: envioNormalizado,
      requiereSag: true,
    });
    window.location.href = "/Carro";
    return;
  }

  throw new Error("No se recibió respuesta válida de la pasarela de pago.");
};

export const confirmarPagoWebpay = async (tokenWs, idPedido = null) => {
  const response = await axios.post(
    `${BFF_URL}/api/bff/pedidos/confirmar-pago`,
    { token: tokenWs, idPedido },
    getAuthHeaders()
  );

  const res = response.data;
  return {
    ...res,
    response_code: res.response_code ?? res.responseCode ?? -1,
    buy_order: res.buy_order || res.buyOrder || "N/A",
    authorization_code: res.authorization_code || res.authorizationCode || "N/A",
    amount: res.amount || res.monto || 0,
    card_detail: res.card_detail || res.cardDetail || { card_number: "****" },
  };
};