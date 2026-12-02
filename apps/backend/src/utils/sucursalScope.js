const ROLES_GLOBALES = ["admin", "administrador"];

export const esAdminGlobal = (usuario) =>
  ROLES_GLOBALES.includes(String(usuario?.rol || "").toLowerCase());

export const obtenerSucursalSesion = (req) => {
  const actor = req.usuario || req.user;
  return actor?.sucursal_id || actor?.sucursalId || null;
};

export const aplicarFiltroSucursal = (req, whereBase = {}) => {
  const actor = req.usuario || req.user;
  if (esAdminGlobal(actor)) {
    return whereBase;
  }
  const sucursalId = obtenerSucursalSesion(req);
  if (!sucursalId) {
    // Si un usuario no-admin no tiene sucursal asignada, no debe ver datos de otras sucursales
    return { ...whereBase, sucursal_id: "00000000-0000-0000-0000-000000000000" };
  }
  return { ...whereBase, sucursal_id: sucursalId };
};

export const resolverSucursalEscritura = (req) => {
  const actor = req.usuario || req.user;
  if (esAdminGlobal(actor) && req.body?.sucursal_id) {
    return req.body.sucursal_id;
  }
  return obtenerSucursalSesion(req);
};
