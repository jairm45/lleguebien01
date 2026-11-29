import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import {
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ResumenSeguidores } from "../components/ResumenSeguidores";
import { useSesion } from "../context/SesionContext";
import { supabase } from "../services/supabase";
import { cabeceraEstudiante } from "../styles/CabeceraEstudianteStyles";
import { styles } from "../styles/ProteccionStyles";

export default function ProteccionScreen() {
  const insets = useSafeAreaInsets();
  const usuarioId = useSesion().session?.user.id;
  const [configuracion, setConfiguracion] = useState<{
    usuarioId: string; sacudidas: number; segundos: number;
  } | "error" | null>(null);
  useFocusEffect(useCallback(() => {
    if (!usuarioId) return;
    let vigente = true;
    async function consultar() {
      const { data, error } = await supabase.from("configuracion_sensores")
        .select("sacudidas_necesarias, tiempo_cancelacion").eq("id_usuario", usuarioId).maybeSingle();
      if (error) throw error;
      if (vigente && usuarioId) setConfiguracion({
        usuarioId,
        sacudidas: Number(data?.sacudidas_necesarias ?? 4),
        segundos: Number(data?.tiempo_cancelacion ?? 8),
      });
    }
    void consultar().catch(() => { if (vigente) setConfiguracion("error"); });
    return () => { vigente = false; };
  }, [usuarioId]));
  const ajustes = configuracion && configuracion !== "error" && configuracion.usuarioId === usuarioId
    ? configuracion : null;
  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <StatusBar style="light" />
      <View style={[cabeceraEstudiante.fondo, { height: insets.top }]} />
      <ScrollView bounces={false}>
        {/* Cabecera Azul */}
        <View style={styles.header}>
          {/* 👇 BOTÓN DE CONFIGURACIÓN (ENGRANAJE) */}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Configurar detección y alertas"
            onPress={() => router.push("/configuracion")}
            style={{ position: "absolute", top: insets.top + 16, right: 20, zIndex: 10 }}
          >
            <MaterialCommunityIcons name="cog" size={26} color="#FFF" />
          </TouchableOpacity>

          <View style={styles.iconContainer}>
            <MaterialCommunityIcons
              name="shield-outline"
              size={60}
              color="#FFF"
            />
          </View>
          <Text style={styles.headerTitle}>Protección en tus recorridos</Text>
          <Text style={styles.headerSubtitle}>
            Durante un recorrido puedes agitar el teléfono para pedir ayuda.
          </Text>
        </View>

        <View style={styles.body}>
          <ResumenSeguidores />

          {/* Cómo funciona */}
          <View style={styles.howItWorks}>
            <Text style={styles.sectionTitle}>Cómo funciona</Text>
            <View style={styles.stepsRow}>
              <View style={styles.step}>
                <View style={[styles.stepIcon, { backgroundColor: "#E8E8F5" }]}>
                  <MaterialCommunityIcons
                    name="cellphone"
                    size={24}
                    color="#1A1E3C"
                  />
                </View>
                <Text style={styles.stepText}>{ajustes
                  ? `Agitas ${ajustes.sacudidas} ${ajustes.sacudidas === 1 ? "vez" : "veces"}`
                  : "Agitas el teléfono"}</Text>
              </View>
              <View style={styles.step}>
                <View style={[styles.stepIcon, { backgroundColor: "#FFF3DF" }]}>
                  <MaterialCommunityIcons
                    name="timer-outline"
                    size={24}
                    color="#F5A623"
                  />
                </View>
                <Text style={styles.stepText}>{ajustes ? `${ajustes.segundos} s para cancelar` : "Puedes cancelar"}</Text>
              </View>
              <View style={styles.step}>
                <View style={[styles.stepIcon, { backgroundColor: "#FFE5E5" }]}>
                  <MaterialCommunityIcons
                    name="bell-alert"
                    size={24}
                    color="#E5484D"
                  />
                </View>
                <Text style={styles.stepText}>Se avisa a tu contacto</Text>
              </View>
            </View>
            {!ajustes && <Text accessibilityLiveRegion="polite" style={styles.headerSubtitleConfig}>
              {configuracion === "error" ? "No se pudo consultar tu configuración." : "Consultando tu configuración…"}
            </Text>}
          </View>

          {/* Botones */}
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
