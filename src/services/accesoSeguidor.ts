export class AccesoSeguidorDenegado extends Error {}

export function errorConsultaSeguidor(mensaje: string, respuesta: {
  status?: number;
  error?: { code?: string } | null;
}): Error {
  const codigo = respuesta.error?.code;
  if (respuesta.status === 401 || respuesta.status === 403 || codigo === "42501") {
    return new AccesoSeguidorDenegado("El acceso de seguidor ya no está disponible para tu cuenta.");
  }
  return new Error(mensaje);
}
