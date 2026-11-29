import * as Location from "expo-location";
import { router, useLocalSearchParams, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Linking, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSesion } from "../../context/SesionContext";
import { useConsultaSeguidor } from "../../hooks/useConsultaSeguidor";
import { CENTRO_BUENAVENTURA, distanciaHaversineMetros, formatearDistancia, type Coordenada } from "../../lib/recorrido";
import { destinoMapa, parametrosMapa } from "../../lib/navegacionSeguidor";
import { consultaMapa, zonaActual, type Seguimiento } from "../../services/seguimientoFamiliar";
import { obtenerZonasRiesgo, type ZonasRiesgo } from "../../services/zonasRiesgo";
import { MapaMapbox } from "../recorrido/MapaMapbox";
import { Avance } from "./Avance";
import { Aviso, Boton, Pantalla, color, ui, useOperacion } from "./Controles";

const sinZonas: ZonasRiesgo = { type: "FeatureCollection", features: [] };
const VIGENCIA_PUNTO_MS = 60_000;

function esPuntoReciente(fecha: number, ahora: number) {
  const edad = ahora - fecha;
  return edad >= -5_000 && edad < VIGENCIA_PUNTO_MS;
}

function describirPunto(fecha: number, horaDeAlerta: boolean, ahora: number) {
  if (!Number.isFinite(fecha)) return "Hora de captura no disponible.";
  const transcurrido = Math.max(0, Math.floor((ahora - fecha) / 1000));
  const edad = transcurrido < 60 ? `${transcurrido} s` : `${Math.floor(transcurrido / 60)} min`;
  const hora = new Date(fecha).toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" });
  return `${horaDeAlerta ? "Hora de la alerta" : "Capturada el"} ${hora} · hace ${edad}`;
}

function EstadoUbicacion({ fecha, horaDeAlerta, puedeEstarEnVivo }: {
  fecha: number; horaDeAlerta: boolean; puedeEstarEnVivo: boolean;
}) {
  const [ahora, ponerHora] = useState(Date.now);
  useEffect(() => {
    const reloj = setInterval(() => ponerHora(Date.now()), 5_000);
    return () => clearInterval(reloj);
  }, []);
  const reciente = puedeEstarEnVivo && esPuntoReciente(fecha, ahora);
  return <View style={styles.ubicacion}>
    <Text accessibilityLiveRegion="polite" style={ui.etiqueta}>{reciente ? "En vivo" : "Última ubicación conocida"}</Text>
    <Text style={ui.texto}>{describirPunto(fecha, horaDeAlerta, ahora)}</Text>
  </View>;
}

export function MapaFamiliar({ emergencia }: { emergencia: boolean }) {
  const usuario = useSesion().session?.user.id;
  const params = useLocalSearchParams<{ recorridoId?: string | string[]; alertaId?: string | string[] }>();
  const ids = parametrosMapa(params.recorridoId, params.alertaId);
  if (!ids.recorridoId) return <Pantalla titulo={emergencia ? "Alerta de emergencia" : "Seguimiento"}>
    <Aviso mensaje={ids.error} />
    <Boton titulo="Volver" accion={volver} />
  </Pantalla>;
  return <ConsultaMapa key={[usuario, ids.recorridoId, ids.alertaId].join("/")} recorridoId={ids.recorridoId} alertaId={ids.alertaId} emergencia={emergencia} />;
}

function volver() {
  if (router.canGoBack()) router.back();
  else router.replace("/seguidor/inicio");
}

function ConsultaMapa({ recorridoId, alertaId, emergencia }: { recorridoId: string; alertaId?: string; emergencia: boolean }) {
  const leer = useMemo(() => consultaMapa(recorridoId, alertaId, emergencia), [recorridoId, alertaId, emergencia]);
  const { datos, error, accesoDenegado, reintentando, reintentar } = useConsultaSeguidor(leer, recorridoId);
  useFocusEffect(useCallback(() => {
    if (!emergencia && !error && datos?.ruta.estado === "emergencia") {
      router.replace(destinoMapa(recorridoId, true, datos.alerta?.id));
    }
  }, [datos, emergencia, error, recorridoId]));
  if (!datos || accesoDenegado) return <Pantalla titulo={emergencia ? "Alerta de emergencia" : "Seguimiento"}>
    <Text style={ui.texto}>{error ?? "Cargando el recorrido…"}</Text>
    {error && !accesoDenegado && <Boton titulo={reintentando ? "Reintentando…" : "Reintentar"} desactivado={reintentando} accion={reintentar} />}
    <Boton secundario titulo="Volver" accion={volver} />
  </Pantalla>;
  return <DetalleMapa datos={datos} emergencia={emergencia} errorConsulta={error}
    reintentando={reintentando} reintentar={reintentar} />;
}

function DetalleMapa({ datos, emergencia, errorConsulta, reintentando, reintentar }: {
  datos: Seguimiento; emergencia: boolean; errorConsulta?: string; reintentando: boolean; reintentar: () => void;
}) {
  const margen = useSafeAreaInsets();
  const { ruta, estudiante, alerta, puntos } = datos;
  const [zonas, setZonas] = useState(sinZonas);
  const [falloZonas, avisarZonas] = useState(false);
  const [propia, setPropia] = useState<Coordenada | null>(null);
  const [seguir, setSeguir] = useState(true);
  const [encuadre, encuadrar] = useState(0);
  const { error, ejecutar } = useOperacion();
  useEffect(() => {
    let vigente = true;
    void obtenerZonasRiesgo().then(z => { if (vigente) setZonas(z); }).catch(() => { if (vigente) avisarZonas(true); });
    if (emergencia && Platform.OS !== "web") {
      void Location.getForegroundPermissionsAsync().then(p => p.granted ? Location.getLastKnownPositionAsync({ maxAge: 300000 }) : null)
        .then(p => { if (p && vigente) setPropia(p.coords); }).catch(() => undefined);
    }
    return () => { vigente = false; };
  }, [emergencia]);

  const ultimo = puntos[puntos.length - 1];
  const usandoAlerta = emergencia && alerta?.lat != null && alerta.lng != null &&
    (!ultimo || Date.parse(alerta.iniciada_en) > Date.parse(ultimo.captured_at));
  const punto = usandoAlerta ? { lat: alerta.lat!, lng: alerta.lng!, captured_at: alerta.iniciada_en, precision_m: null } : ultimo;
  const posicion = punto ? { latitude: punto.lat, longitude: punto.lng, heading: null, precisionM: punto.precision_m, capturedAt: Date.parse(punto.captured_at) } : null;
  const destino = ruta.destino_lat != null && ruta.destino_lng != null ? {
    latitude: ruta.destino_lat, longitude: ruta.destino_lng, nombre: ruta.destino_nombre ?? "Destino",
  } : null;
  const rastro = useMemo(() => puntos.map(p => [p.lng, p.lat]), [puntos]);
  const zona = posicion && zonaActual(zonas, posicion.latitude, posicion.longitude);
  const viva = ruta.estado === "emergencia" && (!alerta || alerta.estado === "activa");
  const final = ruta.estado === "finalizado" || ruta.estado === "cancelado";
  const puedeEstarEnVivo = !final && (!emergencia || viva) && !errorConsulta && !usandoAlerta;
  const nombre = estudiante.nombre_completo;
  const telefono = estudiante.telefono?.replace(/[^+\d]/g, "");
  const titulo = emergencia ? (viva ? `${nombre} necesita ayuda` : "Emergencia finalizada") : nombre;
  async function abrir(url: string) {
    try { await Linking.openURL(url); } catch { throw new Error("No se pudo abrir la aplicación en este dispositivo."); }
  }

  function abrirIndicaciones() {
    if (!punto || !posicion) return;
    const coordenadas = `${punto.lat},${punto.lng}`;
    const url = Platform.OS === "ios" ? `https://maps.apple.com/?daddr=${coordenadas}`
      : `https://www.google.com/maps/dir/?api=1&destination=${coordenadas}`;
    const abrirMapa = () => void ejecutar(() => abrir(url));
    const ahora = Date.now();
    if (puedeEstarEnVivo && esPuntoReciente(posicion.capturedAt, ahora)) {
      abrirMapa();
      return;
    }
    Alert.alert("Última ubicación conocida", describirPunto(posicion.capturedAt, usandoAlerta, ahora), [
      { text: "Cancelar", style: "cancel" },
      { text: "Abrir indicaciones", onPress: abrirMapa },
    ]);
  }

  return <View style={ui.base}>
    <View style={{ backgroundColor: emergencia ? "#AF3035" : color.tinta, borderBottomWidth: 4, borderBottomColor: emergencia ? color.rojo : color.teal, padding: 16, paddingTop: margen.top + 12, gap: 4 }}>
      <Text accessibilityRole="header" style={[ui.seccion, { color: "white" }]}>{titulo}</Text>
    </View>
    <View style={{ flex: 1, minHeight: 110 }}>
      <MapaMapbox zonas={zonas} ruta={ruta.ruta_geojson} rastro={rastro} destino={destino}
        centroInicial={posicion ?? destino ?? CENTRO_BUENAVENTURA} ubicacionActual={posicion}
        seguirUsuario={seguir} onMoverMapa={() => setSeguir(false)} red={!errorConsulta} vistaFamiliar={emergencia ? "emergencia" : "seguimiento"} pulsar={viva} encuadre={encuadre} />
      {!!zona && <Text style={[ui.aviso, { position: "absolute", top: 8, left: 12, right: 12 }]}>Zona de riesgo · {zona}</Text>}
    </View>
    <ScrollView style={{ flexGrow: 0, maxHeight: "49%", backgroundColor: "white" }}
      contentContainerStyle={[ui.cuerpo, { paddingBottom: margen.bottom + 12, gap: 9 }]}>
      <Text style={ui.seccion}>{emergencia ? nombre : ruta.destino_nombre ?? "Recorrido"}</Text>
      {final && <Text style={ui.etiqueta}>{ruta.estado === "finalizado" ? "Llegó a su destino" : "Recorrido cancelado"}</Text>}
      {emergencia && !viva && !final && <Text style={ui.etiqueta}>Alerta cerrada</Text>}
      {posicion ? <EstadoUbicacion fecha={posicion.capturedAt} horaDeAlerta={usandoAlerta} puedeEstarEnVivo={puedeEstarEnVivo} />
        : <Text style={ui.texto}>Todavía no se recibió una ubicación.</Text>}
      {!!errorConsulta && <View style={styles.avisoConsulta}>
        <Text accessibilityLiveRegion="polite" style={ui.texto}>No se pudo actualizar el mapa. {posicion ? "Se muestra el último punto recibido." : "Puedes volver a intentarlo."}</Text>
        <Boton secundario titulo={reintentando ? "Reintentando…" : "Reintentar"} desactivado={reintentando} accion={reintentar} />
      </View>}
      {!emergencia && !final && <Avance ruta={ruta} />}
      {propia && posicion && <Text style={ui.texto}>A unos {formatearDistancia(distanciaHaversineMetros(propia, posicion))} de ti</Text>}
      {falloZonas && <Text style={ui.texto}>Zonas de riesgo no disponibles.</Text>}
      <Aviso mensaje={error} />
      <View style={ui.fila}>
        <Boton icono="phone" titulo="Llamar" peligro={emergencia} desactivado={!telefono} accion={() => ejecutar(() => abrir(`tel:${telefono}`))} />
        {emergencia ? <Boton secundario titulo="Cómo llegar" desactivado={!punto} accion={abrirIndicaciones} />
          : <Boton secundario titulo="Ver ruta" desactivado={!ruta.ruta_geojson} accion={() => { setSeguir(false); encuadrar(n => n + 1); }} />}
      </View>
      {!seguir && <Boton secundario titulo="Centrar estudiante" desactivado={!posicion} accion={() => setSeguir(true)} />}
      <Boton secundario titulo="Volver" accion={volver} />
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  ubicacion: { gap: 2 },
  avisoConsulta: { backgroundColor: "#F4F8F7", padding: 10, borderRadius: 12, gap: 6 },
});
