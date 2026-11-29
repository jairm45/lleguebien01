import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { router } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Aviso, useOperacion } from "../../../components/seguidor/Controles";
import { useEnlaceRecuperacion } from "../../../hooks/useEnlaceRecuperacion";
import { supabase } from "../../../services/supabase";
import { styles } from "../../../styles/RecuperarStyles";

export default function NuevoPin() {
  const enlace = useEnlaceRecuperacion();
  const margen = useSafeAreaInsets();
  const [pin, setPin] = useState("");
  const [confirmarPin, setConfirmarPin] = useState("");
  const entradaConfirmacion = useRef<ComponentRef<typeof TextInput>>(null);
  const { ocupado, ejecutar, error } = useOperacion();

  async function guardarPin() {
    if (enlace !== "listo") throw new Error("Abre un enlace de recuperación vigente.");
    if (pin.length !== 6) throw new Error("El PIN debe tener 6 dígitos.");
    if (pin !== confirmarPin) throw new Error("Los PIN no coinciden.");

    const { error: fallo } = await supabase.auth.updateUser({ password: pin });
    if (fallo) throw new Error(fallo.message);
    router.replace("/rol/recuperar/exito");
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled">
        <View style={[styles.header, { paddingTop: margen.top + 18 }]}>
          <Text style={styles.headerTitle}>Crea tu nuevo PIN</Text>
          <Text style={styles.headerSubtitle}>Elige 6 dígitos que puedas recordar.</Text>
        </View>

        <View style={[styles.body, { paddingBottom: margen.bottom + 25 }]}>
          <Text style={styles.label}>Nuevo PIN</Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={[styles.input, styles.pinInput]}
              accessibilityLabel="Nuevo PIN de seis dígitos"
              value={pin}
              onChangeText={(valor) => setPin(valor.replace(/[^0-9]/g, ""))}
              maxLength={6}
              keyboardType="number-pad"
              secureTextEntry
              autoFocus
              editable={!ocupado}
              returnKeyType="next"
              onSubmitEditing={() => entradaConfirmacion.current?.focus()}
            />
          </View>

          <Text style={styles.label}>Confirmar PIN</Text>
          <View style={styles.inputContainer}>
            <TextInput
              ref={entradaConfirmacion}
              style={[styles.input, styles.pinInput]}
              accessibilityLabel="Confirmar nuevo PIN"
              value={confirmarPin}
              onChangeText={(valor) => setConfirmarPin(valor.replace(/[^0-9]/g, ""))}
              maxLength={6}
              keyboardType="number-pad"
              secureTextEntry
              editable={!ocupado}
            />
          </View>

          <Aviso mensaje={error} />
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ busy: ocupado, disabled: ocupado }}
            style={styles.button}
            onPress={() => void ejecutar(guardarPin)}
            disabled={ocupado}
          >
            <MaterialCommunityIcons name="lock-check-outline" size={20} color="#FFF" />
            <Text style={styles.buttonText}>
              {enlace === "invalido" ? "Revisa el enlace de recuperación" : ocupado ? "Guardando…" : "Guardar nuevo PIN"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
