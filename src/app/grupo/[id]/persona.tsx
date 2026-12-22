import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Entra, Toque } from '@/componentes/animaciones';
import { Avatar } from '@/componentes/avatar';
import { Boton, Hoja, Pantalla, TextoError, Titulo, useAccion } from '@/componentes/basicos';
import { Confirmar } from '@/componentes/confirmar';
import { Presencia } from '@/componentes/flotante';
import { FotoGrande } from '@/componentes/foto-grande';
import { cambiarAdministrador, expulsarMiembro, leerPersona, mensajeDe, type Persona } from '@/lib/datos';
import { useTextos } from '@/lib/idioma';
import { useSesion } from '@/lib/sesion';
import { color, COLORES, letra, SIN_JUGADOR } from '@/lib/tema';
import { fechaCorta, papelDe } from '@/lib/textos';

/** El perfil de alguien del grupo, sobre el color con que juega en él. */
export default function PantallaPersona() {
  const t = useTextos();
  // El color llega desde la lista, para que la pantalla ya aparezca con él.
  const { id, usuario, tono } = useLocalSearchParams<{ id: string; usuario: string; tono?: string }>();
  const yo = useSesion().sesion?.user.id;
  const [persona, setPersona] = useState<Persona | null>();
  const [error, setError] = useState<string | null>(null);
  const [ampliada, setAmpliada] = useState(false);
  const [expulsando, setExpulsando] = useState(false);
  const accion = useAccion();

  const leer = useCallback(
    () =>
      leerPersona(id, usuario).then(
        (leida) => {
          setPersona(leida);
          setError(null);
        },
        (e) => setError(mensajeDe(e)),
      ),
    [id, usuario],
  );
  useFocusEffect(
    useCallback(() => {
      void leer();
    }, [leer]),
  );

  const fondo = COLORES[persona ? (persona.color ?? -1) : Number(tono ?? -1)] ?? SIN_JUGADOR;
  const soyYo = usuario === yo;
  const volver = () => router.dismissTo({ pathname: '/grupo/[id]', params: { id } });

  if (!persona) {
    return (
      <Pantalla fondo={fondo} pie={error || persona === null ? <Boton texto={t.volverAlGrupo} onPress={volver} /> : null}>
        <Stack.Screen options={{ title: t.perfil, headerTitle: '' }} />
        <TextoError>{error ?? (persona === null ? t.yaNoEsta : null)}</TextoError>
      </Pantalla>
    );
  }

  const cambiarPapel = () =>
    accion.ejecutar(async () => {
      await cambiarAdministrador(id, usuario, !persona.admin);
      await leer();
    });
  const cifras = [
    [persona.marcadas, t.frasesMarcadas(persona.marcadas)],
    [persona.lineas, t.lineasHechas(persona.lineas)],
    [persona.bingos, t.bingosCantados(persona.bingos)],
  ] as const;

  return (
    <Pantalla
      fondo={fondo}
      borrosa={ampliada}
      pie={
        soyYo ? (
          <Boton texto={t.editarPerfil} onPress={() => router.push('/perfil')} />
        ) : persona.creador === yo ? (
          <>
            <Boton
              texto={persona.admin ? t.quitarAdmin : t.hacerAdmin}
              tipo="secundario"
              onPress={() => void cambiarPapel()}
              desactivado={accion.ocupado}
            />
            <Boton texto={t.expulsar} tipo="enlacePeligro" onPress={() => setExpulsando(true)} />
          </>
        ) : null
      }
    >
      <Stack.Screen
        options={{
          title: persona.nombre,
          headerTitle: '',
          // La flecha no se puede difuminar: mientras se ve la foto, se quita.
          headerBackVisible: !ampliada,
          headerLeft: ampliada ? () => null : undefined,
        }}
      />
      <Entra modo="saltar" style={e.centro}>
        <Toque
          role={persona.foto ? 'button' : undefined}
          aria-label={persona.foto ? t.verFoto(persona.nombre) : undefined}
          disabled={!persona.foto}
          onPress={() => setAmpliada(true)}
        >
          <Avatar nombre={persona.nombre} foto={persona.foto} lado={176} aro={color.papel} />
        </Toque>
      </Entra>
      <Entra orden={1}>
        <Text style={e.nombre} role="heading">
          {persona.nombre}
        </Text>
        <Text style={e.papel}>{papelDe(t, persona, persona.creador, yo)}</Text>
      </Entra>
      <TextoError>{error ?? accion.error}</TextoError>
      <Hoja estilo={e.hoja}>
        <View style={e.cifras}>
          {cifras.map(([n, texto]) => (
            <View key={texto} style={e.cifra} accessible>
              <Text style={e.numero}>{n}</Text>
              <Text style={e.nota}>{texto}</Text>
            </View>
          ))}
        </View>
        <View style={e.desde}>
          <Text style={e.texto}>{t.enElGrupoDesde}</Text>
          <Text style={e.valor}>{fechaCorta(persona.desde)}</Text>
        </View>
      </Hoja>
      {!soyYo && persona.otrosGrupos.length > 0 ? (
        <Hoja estilo={e.grupos} orden={3}>
          <Titulo>{t.tambienJuntos}</Titulo>
          {persona.otrosGrupos.map((g) => (
            <View key={g.id} style={e.fila}>
              <Avatar nombre={g.nombre} foto={g.foto} lado={44} tono={fondo} />
              <Text style={e.grupo}>{g.nombre}</Text>
            </View>
          ))}
        </Hoja>
      ) : null}
      <Presencia>
        {expulsando ? (
          <Confirmar
            titulo={t.expulsarTitulo(persona.nombre)}
            detalle={t.expulsarDetalle}
            boton={t.expulsar}
            peligro
            onConfirmar={async () => {
              await expulsarMiembro(id, usuario);
              router.dismissTo({ pathname: '/grupo/[id]/miembros', params: { id } });
            }}
            onCerrar={() => setExpulsando(false)}
          />
        ) : null}
      </Presencia>
      <Presencia>
        {ampliada && persona.foto ? (
          <FotoGrande nombre={persona.nombre} foto={persona.foto} onCerrar={() => setAmpliada(false)} />
        ) : null}
      </Presencia>
    </Pantalla>
  );
}

const e = StyleSheet.create({
  centro: { alignItems: 'center', marginTop: 4 },
  nombre: {
    color: color.tinta,
    fontSize: 40,
    lineHeight: 48,
    letterSpacing: -1.4,
    fontFamily: letra.negrita,
    textAlign: 'center',
  },
  papel: { color: color.tinta, fontSize: 17, lineHeight: 23, fontFamily: letra.semi, textAlign: 'center' },
  hoja: { marginTop: 8, paddingBottom: 4, gap: 14 },
  cifras: { flexDirection: 'row', gap: 8 },
  cifra: { flex: 1, alignItems: 'center' },
  numero: { color: color.tinta, fontSize: 40, lineHeight: 48, letterSpacing: -1.4, fontFamily: letra.negrita },
  nota: { color: color.suave, fontSize: 14, lineHeight: 18, fontFamily: letra.media, textAlign: 'center' },
  desde: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 54,
    borderTopWidth: 1,
    borderTopColor: color.raya,
  },
  texto: { flex: 1, color: color.tinta, fontSize: 16, lineHeight: 21, fontFamily: letra.semi },
  valor: { flexShrink: 0, color: color.suave, fontSize: 16, lineHeight: 21, fontFamily: letra.media },
  grupos: { gap: 12 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  grupo: { flex: 1, color: color.tinta, fontSize: 17, lineHeight: 22, fontFamily: letra.semi },
});
