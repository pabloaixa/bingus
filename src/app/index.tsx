import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Boton, Campo, Dialogo, Pantalla, Parrafo, Portada, TextoError, useAccion } from '@/componentes/basicos';
import { Entrar } from '@/componentes/entrar';
import { Numero } from '@/componentes/marcador';
import { MiniCarton } from '@/componentes/mini-carton';
import { Piramide } from '@/componentes/piramide';
import { crearGrupo, mensajeDe, misGrupos, type GrupoConPartida, type PartidaConCasillas } from '@/lib/datos';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';
import { color, COLORES, letra } from '@/lib/tema';
import { resultado } from '@/lib/textos';

export default function Inicio() {
  const { sesion } = useSesion();
  const { codigo } = useLocalSearchParams<{ codigo?: string }>();
  if (!sesion) return <Entrar />;
  const nombre = String(sesion.user.user_metadata.nombre ?? '').trim() || 'Jugador';
  return (
    <>
      <Cuenta nombre={nombre} correo={sesion.user.email} />
      <MisGrupos codigo={codigo} />
    </>
  );
}

/** El círculo con la inicial, arriba a la derecha. */
function Cuenta({ nombre, correo }: { nombre: string; correo?: string }) {
  const [abierta, setAbierta] = useState(false);
  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable role="button" aria-label="Tu cuenta" style={e.cuenta} onPress={() => setAbierta(true)}>
              <View style={e.inicialCuenta}>
                <Text style={e.letraCuenta}>{[...nombre][0]?.toUpperCase()}</Text>
              </View>
            </Pressable>
          ),
        }}
      />
      {abierta ? (
        <Dialogo titulo={nombre} onCerrar={() => setAbierta(false)}>
          <Parrafo>{correo}</Parrafo>
          <Boton
            texto="Cerrar sesión"
            tipo="secundario"
            onPress={() => {
              setAbierta(false);
              void supabase.auth.signOut({ scope: 'local' });
            }}
          />
          <Boton texto="Volver" tipo="enlace" onPress={() => setAbierta(false)} />
        </Dialogo>
      ) : null}
    </>
  );
}

const abrir = (id: string) => router.push({ pathname: '/grupo/[id]', params: { id } });
const hechas = (p: PartidaConCasillas) => p.casillas.filter((c) => (p.estado === 'borrador' ? c.texto : c.marcada_en)).length;

function MisGrupos({ codigo }: { codigo?: string }) {
  const [grupos, setGrupos] = useState<GrupoConPartida[]>();
  const [errorLista, setErrorLista] = useState<string | null>(null);
  const [creando, setCreando] = useState(false);
  const [nombre, setNombre] = useState('');
  const { ocupado, error, ejecutar } = useAccion();

  useFocusEffect(
    useCallback(() => {
      if (codigo) {
        // Se quita de la dirección para que al volver atrás no se abra otra vez.
        router.setParams({ codigo: undefined });
        router.push({ pathname: '/unirse', params: { codigo } });
        return;
      }
      misGrupos().then(
        (lista) => {
          setGrupos(lista);
          setErrorLista(null);
        },
        (e) => setErrorLista(mensajeDe(e)),
      );
    }, [codigo]),
  );

  const crear = () =>
    ejecutar(async () => {
      const id = await crearGrupo(nombre);
      setCreando(false);
      setNombre('');
      abrir(id);
    });

  const jugando = grupos?.filter((g) => g.ultima?.estado === 'activa') ?? [];
  const otros = grupos?.filter((g) => g.ultima?.estado !== 'activa') ?? [];

  return (
    <Pantalla
      pie={
        <>
          <Boton texto="Crear un grupo" onPress={() => setCreando(true)} />
          <Boton texto="Unirme con un código" tipo="secundario" onPress={() => router.push('/unirse')} />
        </>
      }
    >
      <Portada>Tus grupos</Portada>
      <TextoError>{errorLista}</TextoError>
      {grupos?.length === 0 ? (
        <Parrafo>Todavía no estás en ningún grupo. Crea uno para tus amigos o entra en el suyo con un código.</Parrafo>
      ) : null}
      {jugando.map((g) => (
        <EnJuego key={g.id} grupo={g} partida={g.ultima!} />
      ))}
      {otros.length > 0 ? (
        <View style={e.lista}>
          {otros.map((g, i) => (
            <Fila key={g.id} grupo={g} fondo={COLORES[(i + 1) % COLORES.length]!} ultima={i === otros.length - 1} />
          ))}
        </View>
      ) : null}
      {grupos ? <Piramide fondo={grupos.length > 0 ? COLORES[3] : undefined} desde={200} /> : null}

      {creando ? (
        <Dialogo titulo="Crear un grupo" onCerrar={() => setCreando(false)}>
          <Campo
            etiqueta="Nombre del grupo"
            value={nombre}
            onChangeText={setNombre}
            maxLength={40}
            autoFocus
            onSubmitEditing={crear}
          />
          <TextoError>{error}</TextoError>
          <Boton texto="Crear grupo" onPress={crear} desactivado={ocupado || !nombre.trim()} />
          <Boton texto="Cancelar" tipo="enlace" onPress={() => setCreando(false)} />
        </Dialogo>
      ) : null}
    </Pantalla>
  );
}

function EnJuego({ grupo, partida }: { grupo: GrupoConPartida; partida: PartidaConCasillas }) {
  return (
    <Pressable role="link" style={({ pressed }) => [e.enJuego, pressed && e.pulsado]} onPress={() => abrir(grupo.id)}>
      <View style={e.textos}>
        <Text style={e.nombreEnJuego}>{grupo.nombre}</Text>
        <Text style={e.titulo}>{partida.titulo}</Text>
        <View style={e.numero}>
          <Numero hechas={hechas(partida)} total={partida.casillas.length} sobreColor />
        </View>
      </View>
      <MiniCarton casillas={partida.casillas} />
    </Pressable>
  );
}

function Fila({ grupo, fondo, ultima }: { grupo: GrupoConPartida; fondo: string; ultima: boolean }) {
  const p = grupo.ultima;
  return (
    <Pressable
      role="link"
      style={({ pressed }) => [e.fila, !ultima && e.conRaya, pressed && e.pulsado]}
      onPress={() => abrir(grupo.id)}
    >
      <View style={[e.inicial, { backgroundColor: fondo }]}>
        <Text style={e.letraInicial}>{[...grupo.nombre][0]?.toUpperCase()}</Text>
      </View>
      <View style={e.textos}>
        <Text style={e.nombre}>{grupo.nombre}</Text>
        <Text style={e.nota}>
          {!p ? 'Todavía sin bingos' : p.estado === 'borrador' ? 'Estás preparando un bingo' : resultado(p)}
        </Text>
      </View>
      {p ? (
        <Text style={e.nombre}>
          {hechas(p)}/{p.casillas.length}
        </Text>
      ) : null}
    </Pressable>
  );
}

const e = StyleSheet.create({
  cuenta: { width: 44, height: 44, marginRight: 8, alignItems: 'center', justifyContent: 'center' },
  inicialCuenta: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: color.gris,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letraCuenta: { color: color.tinta, fontSize: 16, fontFamily: letra.negrita },
  pulsado: { opacity: 0.7 },
  textos: { flex: 1, minWidth: 0 },
  enJuego: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    paddingLeft: 20,
    borderRadius: 26,
    backgroundColor: color.amarillo,
  },
  nombreEnJuego: { color: color.tinta, fontSize: 19, lineHeight: 24, fontFamily: letra.negrita },
  titulo: { color: color.tinta, fontSize: 16, lineHeight: 21, fontFamily: letra.media },
  numero: { marginTop: 18 },
  lista: { paddingHorizontal: 4 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 76 },
  conRaya: { borderBottomWidth: 1, borderBottomColor: color.raya },
  inicial: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  letraInicial: { color: color.tinta, fontSize: 19, fontFamily: letra.negrita },
  nombre: { color: color.tinta, fontSize: 18, lineHeight: 23, fontFamily: letra.semi },
  nota: { color: color.suave, fontSize: 15, lineHeight: 20, fontFamily: letra.media },
});
