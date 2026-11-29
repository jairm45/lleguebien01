import { useFocusEffect } from "expo-router";
import { useCallback, useId, useRef, useState } from "react";
import { AppState } from "react-native";
import { useSesion } from "../context/SesionContext";
import { AccesoSeguidorDenegado } from "../services/accesoSeguidor";
import { supabase } from "../services/supabase";

// El canal solo indica cambios. Las lecturas pasan siempre por las RPC y RLS del usuario.
export function useConsultaSeguidor<T>(cargar: () => Promise<T>, recorridoId?: string, {
  conservarAlCargar = false,
}: { conservarAlCargar?: boolean } = {}) {
  const { session } = useSesion();
  const usuario = session?.user.id;
  const instancia = useId();
  const [revision, cambiar] = useState(0);
  const reintentar = () => cambiar(n => n + 1);
  const [estado, guardar] = useState<{
    clave: string; valor?: T; error?: string; accesoDenegado?: boolean; reintentando?: boolean;
  }>();
  const clave = [usuario, recorridoId, instancia].join("/");
  const turno = useRef(0);
  useFocusEffect(useCallback(() => {
    if (!usuario) return;
    let vigente = true, ocupado = false, pendiente = false;
    let revisionVinculo = 0;
    const leer = async () => {
      if (!vigente) return;
      if (ocupado) { pendiente = true; return; }
      ocupado = true;
      const vinculoAlIniciar = revisionVinculo;
      try {
        const valor = await cargar();
        if (vigente && vinculoAlIniciar === revisionVinculo) guardar({ clave, valor });
      } catch (error) {
        if (vigente) {
          const accesoDenegado = error instanceof AccesoSeguidorDenegado;
          const mensaje = error instanceof Error ? error.message : "No se pudo actualizar.";
          guardar(anterior => ({
            clave,
            valor: recorridoId && !accesoDenegado && anterior?.clave === clave ? anterior.valor : undefined,
            error: mensaje,
            accesoDenegado,
          }));
        }
      }
      finally {
        ocupado = false;
        if (pendiente && vigente) { pendiente = false; void leer(); }
      }
    };
    guardar(anterior => {
      if ((!recorridoId && !conservarAlCargar) || anterior?.clave !== clave) return undefined;
      if (anterior.accesoDenegado) return anterior;
      return anterior.error || conservarAlCargar ? { ...anterior, reintentando: true } : anterior;
    });
    void leer();
    const canal = supabase.channel(`seguidor/${clave}/${++turno.current}`);
    const tablas = [
      { table: "recorridos", filter: recorridoId ? `id=eq.${recorridoId}` : undefined },
      { table: "alertas", filter: recorridoId ? `id_recorrido=eq.${recorridoId}` : undefined },
      { table: "seguidores", filter: undefined },
    ];
    if (recorridoId) tablas.push({ table: "recorrido_ubicaciones", filter: `recorrido_id=eq.${recorridoId}` });
    for (const tabla of tablas) canal.on("postgres_changes", { event: "*", schema: "public", ...tabla }, () => {
      if (recorridoId && tabla.table === "seguidores") revisionVinculo += 1;
      void leer();
    });
    canal.subscribe(s => { if (s === "SUBSCRIBED") void leer(); });
    const app = AppState.addEventListener("change", s => { if (s === "active") void leer(); });
    const reloj = setInterval(() => { if (AppState.currentState !== "background") void leer(); }, 20000);
    return () => { vigente = false; clearInterval(reloj); app.remove(); void supabase.removeChannel(canal); };
  }, [usuario, instancia, revision, clave, cargar, recorridoId, conservarAlCargar]));
  const actual = estado?.clave === clave ? estado : undefined;
  return {
    datos: actual?.valor,
    error: actual?.error,
    accesoDenegado: actual?.accesoDenegado ?? false,
    reintentando: actual?.reintentando ?? false,
    reintentar,
  };
}
