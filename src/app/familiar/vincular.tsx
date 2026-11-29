import { router } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import { Clipboard, Platform, Pressable, Text, TextInput, View } from "react-native";
import { Aviso, Boton, Campo, Pantalla, ui, useOperacion } from "../../components/seguidor/Controles";
import { extraerCodigo, guardarCodigo } from "../../services/perfilSesion";

export default function Vincular() {
  const [codigo, setCodigo] = useState("");
  const [enlace, setEnlace] = useState("");
  const [pegar, setPegar] = useState(false);
  const entrada = useRef<ComponentRef<typeof TextInput>>(null);
  const entradaEnlace = useRef<ComponentRef<typeof TextInput>>(null);
  const revisionEnlace = useRef(0);
  const [avisoEnlace, setAvisoEnlace] = useState("");
  const { ejecutar, ocupado, error } = useOperacion();
  async function continuar(valor: string) {
    const valido = extraerCodigo(valor);
    if (!valido) throw new Error("Revisa el enlace o escribe el código de seis caracteres.");
    await guardarCodigo(valido);
    router.push({ pathname: "/familiar/invitacion", params: { codigo: valido } });
  }
  async function mostrarEnlace() {
    setPegar(true);
    entradaEnlace.current?.focus();
    setAvisoEnlace("");
    const revision = ++revisionEnlace.current;
    try {
      const valor = Platform.OS === "web" ? await navigator.clipboard?.readText() : await Clipboard.getString();
      if (revision !== revisionEnlace.current) return;
      if (!valor?.trim()) {
        setAvisoEnlace("El portapapeles está vacío. Copia el enlace y pégalo en el campo.");
      } else if (extraerCodigo(valor)) {
        setEnlace(valor);
      } else {
        setAvisoEnlace("El portapapeles no contiene una invitación válida. Pega el enlace que te compartió el estudiante.");
      }
    } catch {
      if (revision === revisionEnlace.current) setAvisoEnlace("No se pudo leer el portapapeles. Usa la opción Pegar del sistema.");
    }
  }
  return <Pantalla titulo="Vincular estudiante" detalle="Invitación">
    <Text style={ui.texto}>Escribe el código que te compartió el estudiante. Vence 24 horas después de generarse.</Text>
    <Pressable onPress={() => entrada.current?.focus()} style={{ position: "relative" }}>
      <View pointerEvents="none" style={{ flexDirection: "row", gap: 6 }}>
        {Array.from({ length: 6 }, (_, i) => <View key={i} style={[ui.entrada, { flex: 1, paddingHorizontal: 0, alignItems: "center", justifyContent: "center" }]}>
          <Text style={ui.seccion}>{codigo[i]}</Text></View>)}
      </View>
      <TextInput ref={entrada} accessibilityLabel="Código de seis caracteres" value={codigo} onChangeText={v => setCodigo(v.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
        autoCapitalize="characters" autoCorrect={false} maxLength={6} style={{ position: "absolute", inset: 0, opacity: 0.02 }} />
    </Pressable>
    <Aviso mensaje={error} />
    <Boton titulo="Vincular y continuar" desactivado={ocupado || codigo.length !== 6} accion={() => ejecutar(() => continuar(codigo))} />
    <Boton secundario titulo="Usar enlace de invitación" desactivado={ocupado} accion={() => void mostrarEnlace()} />
    {pegar && <>
      <Campo titulo="Enlace de invitación" ref={entradaEnlace} autoFocus autoCapitalize="none" autoCorrect={false}
        value={enlace} onChangeText={(valor) => {
          revisionEnlace.current += 1;
          setEnlace(valor);
          setAvisoEnlace("");
        }} />
      <Aviso mensaje={avisoEnlace} />
      <Boton titulo="Abrir invitación" desactivado={ocupado} accion={() => ejecutar(async () => {
        if (!enlace.trim()) throw new Error("Pega el enlace de invitación para continuar.");
        await continuar(enlace);
      })} />
    </>}
    <Boton secundario titulo="Ir a mi inicio" accion={() => router.replace("/seguidor/inicio")} />
  </Pantalla>;
}
