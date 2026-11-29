import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ResumenSeguidores } from "../../components/ResumenSeguidores";
import { listarDestinosGuardados, type DestinoGuardado } from "../../services/destinos";
import { supabase } from "../../services/supabase";
import { cabeceraEstudiante } from "../../styles/CabeceraEstudianteStyles";
import { styles } from "../../styles/InicioStyles";

export default function InicioEstudiante() {
  const insets = useSafeAreaInsets();
  const [nombre, setNombre] = useState("Estudiante");
  const [destino, setDestino] = useState<DestinoGuardado | "cargando" | "error" | null>("cargando");

  useFocusEffect(useCallback(() => {
    let vigente = true;
    void listarDestinosGuardados()
      .then((destinos) => {
        if (vigente) setDestino(destinos.find((guardado) => guardado.es_predeterminado) ?? null);
      })
      .catch(() => {
        if (vigente) setDestino("error");
      });
    return () => { vigente = false; };
  }, []));

  useEffect(() => {
    const obtenerNombre = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: perfil } = await supabase
          .from("perfiles")
          .select("nombre_completo")
          .eq("id", user.id)
          .single();
        if (perfil && perfil.nombre_completo) {
          const primerNombre = perfil.nombre_completo.split(" ")[0];
          setNombre(primerNombre);
        }
      }
    };
    obtenerNombre();
  }, []);

  const nombreDestino = typeof destino === "object" ? destino?.nombre : undefined;
  let etiquetaDestino = "Sin destino";
  let estadoDestino = "Configurar destino";
  let subtitulo = "Elige un destino para comenzar tu recorrido.";

  if (nombreDestino) {
    etiquetaDestino = nombreDestino;
    estadoDestino = "Listo para salir";
    subtitulo = `Tu destino predeterminado es ${nombreDestino}.`;
  } else if (destino === "cargando") {
    etiquetaDestino = "Consultando…";
    estadoDestino = "Cargando destino";
    subtitulo = "Consultando tu destino predeterminado…";
  } else if (destino === "error") {
    etiquetaDestino = "No disponible";
    estadoDestino = "Revisar destino";
    subtitulo = "No se pudo consultar tu destino predeterminado.";
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <View style={[cabeceraEstudiante.fondo, { height: insets.top }]} />
      <ScrollView style={styles.container} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={styles.header}>
          <Text style={styles.greeting}>Hola, {nombre}</Text>
          <Text style={styles.subtitle}>{subtitulo}</Text>

          <View style={styles.statusBadge}>
            <MaterialCommunityIcons
              name="shield-outline"
              size={16}
              color="#1ABC9C"
            />
            <Text style={styles.statusText}>Seguridad del recorrido</Text>
          </View>
        </View>

        <View style={styles.body}>
          {/* Tarjeta del recorrido */}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityHint="Abre la selección de destino para tu recorrido"
            style={styles.card}
            onPress={() => router.push("/iniciar-recorrido")}
          >
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Tu recorrido de hoy</Text>
              <View style={[styles.statusTag, !nombreDestino && styles.statusTagPendiente]}>
                <Text style={styles.statusTagText}>{estadoDestino}</Text>
              </View>
            </View>

            <View style={styles.routeRow}>
              <View style={styles.routePoint}>
                <View style={[styles.iconCircle, { backgroundColor: "#FFF3DF" }]}>
                  <MaterialCommunityIcons
                    name="crosshairs-gps"
                    size={24}
                    color="#F5A623"
                  />
                </View>
                <Text style={styles.routeLabel}>Tu ubicación</Text>
              </View>

              <View style={styles.routeLine} />

              <View style={styles.routePoint}>
                <View style={[styles.iconCircle, nombreDestino ? styles.destinoListo : styles.destinoPendiente]}>
                  <MaterialCommunityIcons name="map-marker-outline" size={24} color={nombreDestino ? "#1ABC9C" : "#73799D"} />
                </View>
                <Text style={styles.routeLabel} numberOfLines={1} ellipsizeMode="tail">
                  {etiquetaDestino}
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          <ResumenSeguidores />

          {/* 👇 NUEVO BOTÓN DE PERMISOS */}
          <TouchableOpacity
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#FFF",
              padding: 15,
              borderRadius: 12,
              marginTop: 10,
              borderWidth: 1,
              borderColor: "#D9DDEF",
            }}
            onPress={() => router.push("/permisos")}
          >
            <MaterialCommunityIcons
              name="shield-lock-outline"
              size={20}
              color="#1A1E3C"
            />
            <Text style={{ color: "#1A1E3C", fontWeight: "600", marginLeft: 10 }}>
              Activar permisos de aplicación
            </Text>
          </TouchableOpacity>

          {/* Botón para iniciar recorrido (Corregido) */}
          <TouchableOpacity
            style={styles.button}
            onPress={() => router.push("/iniciar-recorrido")}
          >
            <MaterialCommunityIcons
              name="map-marker-path"
              size={24}
              color="#FFF"
            />
            <Text style={styles.buttonText}>Iniciar recorrido</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
