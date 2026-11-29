import { router } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";
import { useSesion } from "../../context/SesionContext";
import { guardarPerfilSeguidor, leerCodigo } from "../../services/perfilSesion";
import { estudiantesSeguidos } from "../../services/seguidores";
import { Aviso, Boton, Campo, Pantalla, ui, useOperacion } from "./Controles";

export function Registro({ personal }: { personal: boolean }) {
  const { session, perfil, actualizarPerfil } = useSesion();
  const [identificacion, setIdentificacion] = useState(perfil?.identificacion ?? "");
  const [nombre, setNombre] = useState(perfil?.nombre_completo ?? "");
  const [telefono, setTelefono] = useState(perfil?.telefono ?? "");
  const [pais, setPais] = useState(perfil?.pais ?? "");
  const [ciudad, setCiudad] = useState(perfil?.ciudad ?? "");
  const [parentesco, setParentesco] = useState(perfil?.parentesco ?? "");
  const [direccion, setDireccion] = useState(perfil?.direccion ?? "");
  const { ejecutar, ocupado, error } = useOperacion();
  async function guardar() {
    if (!session || perfil?.rol !== "seguidor") throw new Error("Vuelve a iniciar sesión.");
    if (personal && (!identificacion.trim() || !nombre.trim() || !/^\+?\d{6,15}$/.test(telefono.replace(/[\s()-]/g, ""))))
      throw new Error("Completa tu identificación, nombre y teléfono.");
    if (!personal && (!pais.trim() || !ciudad.trim())) throw new Error("Escribe tu país y ciudad.");
    const parentescoGuardado = parentesco.trim() || null;
    const cambios = personal ? { identificacion: identificacion.trim(), nombre_completo: nombre.trim(), telefono: telefono.trim() }
      : {
        pais: pais.trim(),
        ciudad: ciudad.trim(),
        direccion: direccion.trim() || null,
        ...(parentescoGuardado === perfil.parentesco ? {} : { parentesco: parentescoGuardado }),
      };
    const perfilGuardado = await guardarPerfilSeguidor(session.user.id, cambios);
    await actualizarPerfil(session.user.id, perfilGuardado);
    if (personal) { router.replace("/familiar/ubicacion"); return; }
    const codigo = await leerCodigo();
    if (codigo) router.replace({ pathname: "/familiar/invitacion", params: { codigo } });
    else router.replace((await estudiantesSeguidos()).length ? "/seguidor/inicio" : "/familiar/vincular");
  }
  return <Pantalla detalle={personal ? "Registro · 1 de 2" : "Registro · 2 de 2"} titulo={personal ? "Datos personales" : "Ubicación y parentesco"}>
    <Text style={[ui.etiqueta, { alignSelf: "flex-start", borderRadius: 14, padding: 8, backgroundColor: "#D9F5ED" }]}>Seguidor o familiar</Text>
    {personal ? <>
      <Campo titulo="Identificación" value={identificacion} onChangeText={setIdentificacion} />
      <Campo titulo="Correo electrónico" editable={false} value={session?.user.email ?? ""} />
      <Campo titulo="Nombre completo" autoComplete="name" value={nombre} onChangeText={setNombre} />
      <Campo titulo="Teléfono" keyboardType="phone-pad" value={telefono} onChangeText={setTelefono} />
    </> : <>
      <Campo titulo="País" value={pais} onChangeText={setPais} />
      <Campo titulo="Ciudad" value={ciudad} onChangeText={setCiudad} />
      <Campo titulo="Parentesco (opcional)" value={parentesco} onChangeText={setParentesco} />
      <Campo titulo="Dirección (opcional)" value={direccion} onChangeText={setDireccion} />
    </>}
    <Aviso mensaje={error} />
    <Boton titulo="Guardar y continuar" desactivado={ocupado} accion={() => ejecutar(guardar)} />
  </Pantalla>;
}
