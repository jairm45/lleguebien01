import Icono from "@expo/vector-icons/MaterialCommunityIcons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { Avatar, Aviso, Boton, Pantalla, ui, color } from "../../../components/seguidor/Controles";
import { Avance, hora } from "../../../components/seguidor/Avance";
import { useSesion } from "../../../context/SesionContext";
import { useConsultaSeguidor } from "../../../hooks/useConsultaSeguidor";
import { destinoMapa } from "../../../lib/navegacionSeguidor";
import { cargarInicio } from "../../../services/seguimientoFamiliar";

export default function Inicio() {
  const { perfil } = useSesion();
  const { datos, error, reintentar } = useConsultaSeguidor(cargarInicio);
  const rutas = datos?.rutas.slice().sort((a,b) => Number(b.estado === "emergencia") - Number(a.estado === "emergencia"));
  return <Pantalla titulo={`Hola, ${perfil?.nombre_completo?.split(" ")[0] ?? ""}`} detalle="Seguidor o familiar"
    accion={<Pressable accessibilityLabel="Ir a alertas" accessibilityRole="button" hitSlop={12} onPress={() => router.navigate("/seguidor/alertas")}>
      <Icono name="bell-outline" color={color.navy} size={26} /></Pressable>}>
    <Aviso mensaje={error} />{error && <Boton titulo="Reintentar" accion={reintentar} />}
    {!datos && !error && <Text style={ui.texto}>Cargando estudiantes…</Text>}
    {rutas?.map(r => {
      const emergencia = r.estado === "emergencia";
      const abrir = () => router.push(destinoMapa(r.id, emergencia));
      return <Pressable accessibilityRole="button" onPress={abrir} key={r.id} style={[ui.tarjeta, emergencia && { borderColor: color.rojo, backgroundColor: "#FFF1F1" }]}>
        <Text style={[ui.etiqueta, { color: emergencia ? "#AD292F" : color.tinta }]}>{emergencia ? "Alerta de emergencia" : "● En vivo"}</Text>
        <Text style={ui.seccion}>{datos?.estudiantes.find(e => e.id === r.id_usuario)?.nombre_completo}</Text>
        {!emergencia && <Avance ruta={r} />}
        <View style={[ui.boton, { backgroundColor: emergencia ? "#B83136" : color.tinta }]}>
          <Text style={[ui.botonTexto, { color: "white" }]}>{emergencia ? "Ver emergencia" : "Ver en el mapa"}</Text>
        </View>
      </Pressable>;
    })}
    <Text style={ui.seccion}>Mis estudiantes</Text>
    {datos?.estudiantes.length === 0 && <Text style={ui.texto}>Aún no acompañas a ningún estudiante. Usa su invitación para empezar.</Text>}
    {datos?.estudiantes.map(e => {
      const actual = e.recorrido_actual;
      const ultimo = e.ultimo_recorrido_finalizado;
      let actividad = "Aún sin recorrido";
      if (actual) {
        const destino = actual.destino_nombre?.trim();
        actividad = actual.estado === "emergencia" ? "Necesita ayuda"
          : destino ? `Inició un recorrido hacia ${destino}` : "Inició un recorrido";
      } else if (ultimo?.finalizado_en) {
        const destino = ultimo.destino_nombre?.trim() || "su destino";
        actividad = `Llegó a ${destino} · ${hora(ultimo.finalizado_en)}`;
      }
      return <View key={e.id} style={[ui.tarjeta, ui.fila]}>
        <Avatar nombre={e.nombre_completo} />
        <View style={{ flex: 1 }}>
          <Text style={ui.etiqueta}>{e.nombre_completo}</Text>
          <Text style={ui.texto}>{actividad}</Text>
        </View>
      </View>;
    })}
    <Pressable accessibilityRole="button" style={[ui.boton, { borderWidth: 1, borderStyle: "dashed", borderColor: color.tinta }]}
      onPress={() => router.push("/familiar/vincular")}><Text style={[ui.botonTexto, { color: color.tinta }]}>+ Vincular otro estudiante</Text></Pressable>
  </Pantalla>;
}
