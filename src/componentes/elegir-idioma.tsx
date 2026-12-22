import { StyleSheet, Text, View } from 'react-native';

import { Boton, Hoja, Pantalla, Portada } from '@/componentes/basicos';
import { IDIOMAS, idiomaDelMovil, useIdioma } from '@/lib/idioma';
import { color, letra } from '@/lib/tema';

import { Entra, Toque } from './animaciones';
import { Icono } from './iconos';

/** La lista de idiomas. Al tocar uno, la app entera cambia al momento. */
export function ElegirIdioma({ boton, onListo }: { boton: string; onListo: () => void }) {
  const { t, idioma, cambiar } = useIdioma();
  return (
    <Pantalla pie={<Boton texto={boton} onPress={onListo} />}>
      <Portada>{t.eligeIdioma}</Portada>
      <Hoja estilo={e.lista}>
        {IDIOMAS.map(({ id, nombre }, i) => (
          <Toque
            key={id}
            role="radio"
            aria-checked={id === idioma}
            aria-label={nombre}
            onPress={() => cambiar(id)}
            hundir={0.98}
            style={[e.fila, i > 0 && e.conRaya]}
          >
            <View style={e.textos}>
              <Text style={e.nombre}>{nombre}</Text>
              {id === idiomaDelMovil ? <Text style={e.nota}>{t.elDeTuMovil}</Text> : null}
            </View>
            <View style={[e.marca, id === idioma && e.marcada]}>
              {id === idioma ? (
                <Entra modo="saltar">
                  <Icono nombre="hecho" tono={color.papel} lado={18} grosor={2.8} />
                </Entra>
              ) : null}
            </View>
          </Toque>
        ))}
      </Hoja>
    </Pantalla>
  );
}

const e = StyleSheet.create({
  lista: { marginTop: 6, paddingVertical: 4, gap: 0 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 },
  conRaya: { borderTopWidth: 1, borderTopColor: color.raya },
  textos: { flex: 1 },
  nombre: { color: color.tinta, fontSize: 17, lineHeight: 22, fontFamily: letra.semi },
  nota: { color: color.suave, fontSize: 14, lineHeight: 18, fontFamily: letra.media },
  marca: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: color.borde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  marcada: { backgroundColor: color.tinta, borderColor: color.tinta },
});
