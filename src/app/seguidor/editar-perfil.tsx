import Icono from "@expo/vector-icons/MaterialCommunityIcons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Aviso, Boton, Campo, color, Pantalla, ui, useOperacion } from "../../components/seguidor/Controles";
import { useSesion } from "../../context/SesionContext";
import { guardarPerfilSeguidor } from "../../services/perfilSesion";

const sugerencias = ["Madre", "Padre", "Hermano/a", "Pareja", "Familiar", "Amigo/a"];

function volverAlPerfil() {
  router.dismissTo("/seguidor/perfil");
}

export default function EditarPerfilSeguidor() {
  const { session, perfil, actualizarPerfil } = useSesion();
  const [nombre, setNombre] = useState(perfil?.nombre_completo ?? "");
  const [identificacion, setIdentificacion] = useState(perfil?.identificacion ?? "");
  const [telefono, setTelefono] = useState(perfil?.telefono ?? "");
  const [pais, setPais] = useState(perfil?.pais ?? "");
  const [ciudad, setCiudad] = useState(perfil?.ciudad ?? "");
  const [parentesco, setParentesco] = useState(perfil?.parentesco ?? "");
  const [direccion, setDireccion] = useState(perfil?.direccion ?? "");
  const { ejecutar, ocupado, error } = useOperacion();

  async function guardar() {
    if (!session || perfil?.rol !== "seguidor") throw new Error("Vuelve a iniciar sesión.");
    if (!nombre.trim() || !identificacion.trim()) throw new Error("Escribe tu nombre completo y tu identificación.");
    if (!/^\+?\d{6,15}$/.test(telefono.replace(/[\s()-]/g, ""))) throw new Error("Escribe un número de teléfono válido.");
    if (!pais.trim() || !ciudad.trim()) throw new Error("Escribe tu país y ciudad.");

    const parentescoGuardado = parentesco.trim() || null;
    const perfilGuardado = await guardarPerfilSeguidor(session.user.id, {
      nombre_completo: nombre.trim(),
      identificacion: identificacion.trim(),
      telefono: telefono.trim(),
      pais: pais.trim(),
      ciudad: ciudad.trim(),
      direccion: direccion.trim() || null,
      ...(parentescoGuardado === perfil.parentesco ? {} : { parentesco: parentescoGuardado }),
    });
    await actualizarPerfil(session.user.id, perfilGuardado);
    volverAlPerfil();
  }

  return (
    <Pantalla
      titulo="Editar perfil"
      accion={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver al perfil"
          disabled={ocupado}
          onPress={volverAlPerfil}
          style={({ pressed }) => [styles.volver, (pressed || ocupado) && styles.atenuado]}
        >
          <Icono name="arrow-left" size={23} color={color.navy} />
        </Pressable>
      }
    >
      <Campo titulo="Nombre completo" value={nombre} onChangeText={setNombre} autoComplete="name" editable={!ocupado} />
      <Campo titulo="Número de identificación" value={identificacion} onChangeText={setIdentificacion} editable={!ocupado} />
      <Campo titulo="Correo electrónico (solo lectura)" value={session?.user.email ?? ""} editable={false} style={styles.correo} />
      <Campo titulo="Teléfono" value={telefono} onChangeText={setTelefono} keyboardType="phone-pad" autoComplete="tel" editable={!ocupado} />
      <Campo titulo="País" value={pais} onChangeText={setPais} editable={!ocupado} />
      <Campo titulo="Ciudad" value={ciudad} onChangeText={setCiudad} editable={!ocupado} />

      <View style={styles.parentesco}>
        <Campo titulo="Parentesco" value={parentesco} onChangeText={setParentesco} editable={!ocupado} />
        <View style={styles.sugerencias}>
          {sugerencias.map((sugerencia) => {
            const seleccionada = parentesco === sugerencia;
            return (
              <Pressable
                key={sugerencia}
                accessibilityRole="button"
                accessibilityState={{ selected: seleccionada, disabled: ocupado }}
                disabled={ocupado}
                onPress={() => setParentesco(sugerencia)}
                style={({ pressed }) => [styles.opcion, seleccionada && styles.seleccionada, (pressed || ocupado) && styles.atenuado]}
              >
                <Text style={styles.opcionTexto}>{sugerencia}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Campo titulo="Dirección (opcional)" value={direccion} onChangeText={setDireccion} autoComplete="street-address" editable={!ocupado} />
      <Aviso mensaje={error} />
      <Boton titulo={ocupado ? "Guardando…" : "Guardar cambios"} desactivado={ocupado} accion={() => void ejecutar(guardar)} />
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  volver: { ...ui.boton, minWidth: 48, paddingHorizontal: 10, backgroundColor: "#D9F5ED" },
  atenuado: { opacity: 0.58 },
  correo: { ...ui.entrada, backgroundColor: "#E7EEEC" },
  parentesco: { gap: 8 },
  sugerencias: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  opcion: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#AEBDB9",
    backgroundColor: "#FFFFFF",
  },
  seleccionada: { backgroundColor: "#D9F5ED", borderColor: color.tinta },
  opcionTexto: { fontSize: 14, fontWeight: "600", color: color.tinta },
});
