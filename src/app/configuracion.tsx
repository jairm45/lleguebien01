import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { supabase } from "../services/supabase";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Aviso, useOperacion } from "../components/seguidor/Controles";
import { cabeceraEstudiante } from "../styles/CabeceraEstudianteStyles";
import { styles } from "../styles/ConfiguracionStyles";

export default function ConfiguracionScreen() {
  const insets = useSafeAreaInsets();
  const [sacudidas, setSacudidas] = useState(4);
  const [tiempoCancelacion, setTiempoCancelacion] = useState(8);
  const [contactoNombre, setContactoNombre] = useState("");
  const [contactoTelefono, setContactoTelefono] = useState("");
  const [contactoEmail, setContactoEmail] = useState("");
  const [cargando, setCargando] = useState(true);
  const { ocupado: guardando, ejecutar, error: errorGuardado } = useOperacion();

  useEffect(() => {
    const cargarConfig = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from("configuracion_sensores")
          .select("*")
          .eq("id_usuario", user.id)
          .single();

        if (data) {
          setSacudidas(data.sacudidas_necesarias);
          setTiempoCancelacion(data.tiempo_cancelacion);
          setContactoNombre(data.contacto_nombre || "");
          setContactoTelefono(data.contacto_telefono || "");
          setContactoEmail(data.contacto_email || "");
        }
      }
      setCargando(false);
    };
    cargarConfig();
  }, []);

  const guardarConfig = async () => {
    if (!contactoNombre || !contactoTelefono || !contactoEmail) {
      throw new Error("Completa todos los datos del contacto de emergencia.");
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("No hay sesión activa.");

    const { error } = await supabase.from("configuracion_sensores").upsert({
      id_usuario: user.id,
      sacudidas_necesarias: sacudidas,
      tiempo_cancelacion: tiempoCancelacion,
      contacto_nombre: contactoNombre,
      contacto_telefono: contactoTelefono,
      contacto_email: contactoEmail,
    });

    if (error) throw new Error(error.message);
    Alert.alert("¡Guardado!", "Tu configuración se ha actualizado.");
    router.back();
  };

  if (cargando) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#1A1E3C",
        }}
      >
        <Text style={{ color: "#FFF" }}>Cargando configuración...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <StatusBar style="light" />
      <View style={[cabeceraEstudiante.fondo, { height: insets.top }]} />
      {/* 👇 KeyboardAvoidingView para que el teclado no tape los campos */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <ScrollView
          bounces={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1 }}
        >
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Configuración</Text>
            <Text style={styles.headerSubtitle}>
              Ajusta cómo funciona la alerta de emergencia.
            </Text>
          </View>

          <View style={styles.body}>
            {/* Sacudidas necesarias */}
            <Text style={styles.sectionTitle}>
              Sacudidas para activar la alerta
            </Text>
            <View style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.label}>Número de sacudidas</Text>
                <View style={styles.stepper}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Disminuir el número de sacudidas"
                    disabled={guardando || sacudidas <= 1}
                    style={styles.stepButton}
                    onPress={() => setSacudidas((valor) => Math.max(1, valor - 1))}
                  >
                    <Text style={styles.stepButtonText}>-</Text>
                  </TouchableOpacity>
                  <Text style={styles.value}>{sacudidas}</Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Aumentar el número de sacudidas"
                    disabled={guardando}
                    style={styles.stepButton}
                    onPress={() => setSacudidas((valor) => valor + 1)}
                  >
                    <Text style={styles.stepButtonText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Tiempo de cancelación */}
            <Text style={styles.sectionTitle}>
              Tiempo para cancelar la alerta
            </Text>
            <View style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.label}>Segundos de espera</Text>
                <View style={styles.stepper}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Disminuir los segundos para cancelar la alerta"
                    disabled={guardando || tiempoCancelacion <= 3}
                    style={styles.stepButton}
                    onPress={() =>
                      setTiempoCancelacion((valor) => Math.max(3, valor - 1))
                    }
                  >
                    <Text style={styles.stepButtonText}>-</Text>
                  </TouchableOpacity>
                  <Text style={styles.value}>{tiempoCancelacion}</Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Aumentar los segundos para cancelar la alerta"
                    disabled={guardando}
                    style={styles.stepButton}
                    onPress={() => setTiempoCancelacion((valor) => valor + 1)}
                  >
                    <Text style={styles.stepButtonText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Contacto de emergencia */}
            <Text style={styles.sectionTitle}>Contacto de emergencia</Text>
            <View style={styles.card}>
              <Text style={styles.label}>Nombre</Text>
              <View style={styles.inputContainer}>
                <MaterialCommunityIcons
                  name="account-outline"
                  size={20}
                  color="#73799D"
                />
                <TextInput
                  style={styles.input}
                  placeholder="Nombre del contacto"
                  value={contactoNombre}
                  editable={!guardando}
                  onChangeText={setContactoNombre}
                />
              </View>

              <Text style={[styles.label, { marginTop: 15 }]}>Teléfono</Text>
              <View style={styles.inputContainer}>
                <MaterialCommunityIcons
                  name="phone-outline"
                  size={20}
                  color="#73799D"
                />
                <TextInput
                  style={styles.input}
                  placeholder="Número de teléfono"
                  keyboardType="phone-pad"
                  value={contactoTelefono}
                  editable={!guardando}
                  onChangeText={setContactoTelefono}
                />
              </View>

              <Text style={[styles.label, { marginTop: 15 }]}>
                Correo electrónico
              </Text>
              <View style={styles.inputContainer}>
                <MaterialCommunityIcons
                  name="email-outline"
                  size={20}
                  color="#73799D"
                />
                <TextInput
                  style={styles.input}
                  placeholder="Correo del contacto"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={contactoEmail}
                  editable={!guardando}
                  onChangeText={setContactoEmail}
                />
              </View>
            </View>

            <Aviso mensaje={errorGuardado} />
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ busy: guardando, disabled: guardando }}
              style={styles.button}
              onPress={() => void ejecutar(guardarConfig)}
              disabled={guardando}
            >
              <MaterialCommunityIcons
                name="content-save-outline"
                size={20}
                color="#FFF"
              />
              <Text style={styles.buttonText}>{guardando ? "Guardando…" : "Guardar configuración"}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
