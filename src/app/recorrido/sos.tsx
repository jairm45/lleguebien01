import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useRecorrido } from "../../context/RecorridoContext";
import type { ModoAlerta } from "../../services/emergencias";
import {
  obtenerSeguidoresActivos,
  type Seguidor,
} from "../../services/seguidores";
import { styles } from "../../styles/EmergenciaStyles";

const RADIO = 88;
const CIRCUNFERENCIA = 2 * Math.PI * RADIO;
const DURACION_PRESION_MS = 3000;
const accionesSosAndroid = [{ name: "activate" }];

export default function SosScreen() {
  const insets = useSafeAreaInsets();
  const { iniciarEmergencia } = useRecorrido();
  const parametros = useLocalSearchParams<{
    modo?: string;
    origen?: string;
  }>();

  const [modoElegido, setModo] = useState<ModoAlerta>(
    parametros.modo === "silencioso" ? "silencioso" : "sonoro",
  );
  const rapido = parametros.origen === "notificacion";
  const modo = rapido ? "silencioso" : modoElegido;
  const [seguidores, setSeguidores] = useState<Seguidor[]>([]);
  const [cargandoSeguidores, setCargandoSeguidores] = useState(true);
  const [progreso, setProgreso] = useState(0);
  const [presionando, setPresionando] = useState(false);
  const [activando, setActivando] = useState(false);
  const cambioModoBloqueado = activando || presionando;
  const sonoroBloqueado = rapido || cambioModoBloqueado;

  const intervaloRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const disparadoRef = useRef(false);

  useEffect(() => {
    let activo = true;

    const cargarSeguidores = async () => {
      try {
        const datos = await obtenerSeguidoresActivos();
        if (activo) setSeguidores(datos);
      } catch {
        if (activo) setSeguidores([]);
      } finally {
        if (activo) setCargandoSeguidores(false);
      }
    };

    void cargarSeguidores();

    return () => {
      activo = false;

      if (intervaloRef.current) {
        clearInterval(intervaloRef.current);
        intervaloRef.current = null;
      }
    };
  }, []);

  const detenerPresion = () => {
    if (intervaloRef.current) {
      clearInterval(intervaloRef.current);
      intervaloRef.current = null;
    }

    if (!disparadoRef.current) {
      setPresionando(false);
      setProgreso(0);
    }
  };

  const disparar = async () => {
    if (disparadoRef.current) return;

    disparadoRef.current = true;
    detenerPresion();
    setPresionando(false);
    setActivando(true);
    if (Platform.OS === "ios") {
      AccessibilityInfo.announceForAccessibility(`Activando SOS en modo ${modo}.`);
    }

    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Warning,
    );

    try {
      await iniciarEmergencia(
        parametros.origen === "notificacion" ? "notificacion_rapida" : "manual",
        modo,
      );
      router.replace({ pathname: "/recorrido/emergencia", params: { modo } });
    } catch (error) {
      disparadoRef.current = false;
      setActivando(false);
      setProgreso(0);

      Alert.alert(
        "No se pudo activar el SOS",
        error instanceof Error ? error.message : "Inténtalo de nuevo.",
      );
    }
  };

  const confirmarActivacion = () => {
    if (disparadoRef.current) return;
    detenerPresion();
    Alert.alert(
      `Activar SOS en modo ${modo}`,
      "Se iniciará la emergencia y se avisará a tus seguidores.",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Activar SOS", onPress: () => void disparar() },
      ],
    );
  };

  const iniciarPresion = () => {
    if (disparadoRef.current || intervaloRef.current) return;

    setPresionando(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const inicio = Date.now();

    intervaloRef.current = setInterval(() => {
      const avance = Math.min(
        1,
        (Date.now() - inicio) / DURACION_PRESION_MS,
      );

      setProgreso(avance);

      if (avance >= 1) {
        void disparar();
      }
    }, 50);
  };

  const progresoOffset = CIRCUNFERENCIA * (1 - progreso);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.sosHeader}>
          <Text style={styles.sosTitle}>Emergencia SOS</Text>
          <Text style={styles.sosSubtitle}>
            Activa una alerta manual. Tus seguidores recibirán tu ubicación.
          </Text>
        </View>

        <View style={styles.modeRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Modo sonoro"
            accessibilityState={{ selected: modo === "sonoro", disabled: sonoroBloqueado }}
            disabled={sonoroBloqueado}
            onPress={() => setModo("sonoro")}
            style={[
              styles.modeCard,
              modo === "sonoro" && styles.modeCardActive,
            ]}
          >
            <MaterialCommunityIcons
              name="volume-high"
              size={24}
              color="#FFFFFF"
            />
            <Text style={styles.modeTitle}>Modo sonoro</Text>
            <Text style={styles.modeText}>Alarma disuasiva</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Modo silencioso"
            accessibilityState={{ selected: modo === "silencioso", disabled: cambioModoBloqueado }}
            disabled={cambioModoBloqueado}
            onPress={() => setModo("silencioso")}
            style={[
              styles.modeCard,
              modo === "silencioso" && styles.modeCardActive,
            ]}
          >
            <MaterialCommunityIcons
              name="volume-off"
              size={24}
              color="#FFFFFF"
            />
            <Text style={styles.modeTitle}>Modo silencioso</Text>
            <Text style={styles.modeText}>Discreto, sin sonido fuerte</Text>
          </Pressable>
        </View>

        <View style={styles.followersCard}>
          <Text style={styles.followersTitle}>
            {cargandoSeguidores
              ? "Cargando seguidores..."
              : seguidores.length > 0
                ? `Se avisará a ${seguidores.length} seguidor(es):`
                : "Aún no tienes seguidores vinculados"}
          </Text>

          {!cargandoSeguidores && seguidores.length === 0 ? (
            <Text style={styles.followersEmpty}>
              La emergencia se registrará igualmente. Cuando vincules
              seguidores, recibirán el aviso.
            </Text>
          ) : (
            seguidores.slice(0, 4).map((seguidor) => (
              <View key={seguidor.id} style={styles.followerRow}>
                <View style={styles.avatarSmall}>
                  <Text style={styles.avatarSmallText}>
                    {seguidor.nombre.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.followerName} numberOfLines={1}>
                  {seguidor.nombre}
                </Text>
              </View>
            ))
          )}
        </View>

        <View style={styles.sosWrap}>
          <Svg
            width={190}
            height={190}
            style={{ position: "absolute" }}
            pointerEvents="none"
          >
            <Circle
              cx={95}
              cy={95}
              r={RADIO}
              stroke="rgba(255,255,255,0.14)"
              strokeWidth={8}
              fill="none"
            />
            <Circle
              cx={95}
              cy={95}
              r={RADIO}
              stroke="#FFFFFF"
              strokeWidth={8}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${CIRCUNFERENCIA} ${CIRCUNFERENCIA}`}
              strokeDashoffset={progresoOffset}
              transform="rotate(-90 95 95)"
            />
          </Svg>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={activando ? `Activando SOS en modo ${modo}` : `Activar SOS en modo ${modo}`}
            accessibilityHint="Abre una confirmación antes de activar la emergencia"
            accessibilityState={{ busy: activando, disabled: activando }}
            accessibilityActions={Platform.OS === "android" ? accionesSosAndroid : undefined}
            onAccessibilityAction={confirmarActivacion}
            onAccessibilityTap={confirmarActivacion}
            disabled={activando}
            onPressIn={iniciarPresion}
            onPressOut={detenerPresion}
            style={({ pressed }) => [
              styles.sosButton,
              (pressed || presionando) && styles.sosButtonPressed,
            ]}
          >
            <Text style={styles.sosText}>SOS</Text>
          </Pressable>
        </View>

        <Text accessibilityLiveRegion="polite" style={styles.sosHint}>
          {activando
            ? `Activando SOS en modo ${modo}…`
            : "Mantén presionado 3 segundos para activar la emergencia."}
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancelar SOS"
          disabled={activando}
          onPress={() => router.dismissTo("/recorrido")}
          style={[styles.cancelLink, activando && styles.pressed]}
        >
          <Text style={styles.cancelLinkText}>Cancelar</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
