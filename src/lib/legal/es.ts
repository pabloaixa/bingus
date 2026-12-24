import type { Legales } from '.';
import { RESPONSABLE } from './responsable';

const { nombre, correo } = RESPONSABLE;

/** Esta es la versión original: las demás son traducciones suyas. */
export const es: Legales = {
  privacidad: [
    {
      titulo: 'Quién responde de tus datos',
      parrafos: [`${nombre}, que ha creado Bingus como proyecto personal. Para cualquier cosa sobre tus datos, escribe a ${correo}.`],
    },
    {
      titulo: 'Qué guardamos y para qué',
      parrafos: [
        '• Tu cuenta: correo, contraseña y nombre. Sin ellos no puedes entrar. La contraseña se guarda cifrada y nadie puede leerla.',
        '• Tu foto, solo si la pones. La cámara y la galería se usan únicamente cuando eliges una foto.',
        '• Tus grupos: en cuáles estás, desde cuándo, tu color y si los administras.',
        '• Los bingos: sus frases, qué casillas marcaste y cuándo.',
        '• Datos técnicos de las conexiones, como la dirección IP, la hora y el tipo de dispositivo, para que el servicio funcione y sea seguro.',
        '• En tu dispositivo: la sesión abierta y el idioma. No usamos cookies de publicidad ni de seguimiento.',
        'No hay anuncios ni estadísticas de uso, no vendemos tus datos y no tomamos decisiones automáticas sobre ti.',
      ],
    },
    {
      titulo: 'Por qué podemos usarlos',
      parrafos: [
        'Los datos de tu cuenta, tus grupos y tus bingos hacen falta para darte el servicio que pides al aceptar las normas de uso. Los datos técnicos, y los de quien aparece en un bingo sin tener cuenta, se tratan por interés legítimo: mantener la app segura y permitir que un grupo de amigos juegue.',
      ],
    },
    {
      titulo: 'Quién puede verlos',
      parrafos: [
        '• La gente de tus grupos ve tu nombre, tu foto, tu color y lo que marcas y, al acabar un bingo individual, qué cartón escribiste. No ve tu correo.',
        '• Una foto se puede abrir sin cuenta si se tiene su dirección, que es larga y aleatoria.',
        '• Supabase guarda los datos por encargo nuestro, en servidores de Fráncfort (Alemania). Es una empresa de Singapur y, para dar soporte, puede acceder a ellos desde fuera de la Unión Europea, con las cláusulas de protección que aprobó la Comisión Europea.',
        '• GitHub, de Estados Unidos, aloja la web y las descargas. Recibe tu dirección IP cuando las visitas y cuando la app busca una versión nueva, y la trata según su propia política.',
        '• Las autoridades, solo si la ley nos obliga.',
      ],
    },
    {
      titulo: 'Cuánto tiempo',
      parrafos: [
        'Hasta que borres tu cuenta, en Tu perfil › Borrar mi cuenta. Se borran en ese momento tu correo, tu contraseña, tu nombre, tu foto y tu relación con los grupos. Las frases y las casillas marcadas siguen en el grupo sin tu nombre, hasta que alguien borre el bingo o el grupo.',
        'Los registros técnicos de Supabase y GitHub caducan solos, según sus plazos.',
      ],
    },
    {
      titulo: 'Tus derechos',
      parrafos: [
        `Puedes pedir una copia de tus datos, corregirlos, borrarlos, llevártelos a otro servicio, limitar su uso u oponerte a él. Escribe a ${correo} y te contestaremos en un mes como máximo. También puedes hacerlo si no tienes cuenta y apareces en un bingo o en una foto.`,
        'Si crees que no lo hemos hecho bien, puedes reclamar ante la Agencia Española de Protección de Datos: www.aepd.es.',
      ],
    },
    {
      titulo: 'Menores',
      parrafos: ['Bingus es para personas de 14 años o más. Si sabemos que una cuenta es de alguien menor, la borraremos.'],
    },
    {
      titulo: 'Cambios',
      parrafos: ['Si cambia algo importante, te lo enseñaremos en la app antes de que sigas usándola.'],
    },
  ],
  normas: [
    {
      titulo: 'Qué es Bingus',
      parrafos: [
        `Una app gratuita para jugar con tus amigos a bingos de frases. La mantiene ${nombre} como proyecto personal. Al crear una cuenta aceptas estas normas.`,
      ],
    },
    {
      titulo: 'Quién puede usarla',
      parrafos: ['Personas de 14 años o más, con una cuenta propia y un correo suyo.'],
    },
    {
      titulo: 'Lo que no se puede hacer',
      parrafos: [
        '• Insultar, amenazar, acosar o discriminar a nadie.',
        '• Contar cosas íntimas o falsas de otras personas.',
        '• Subir fotos de alguien sin su permiso, o fotos sexuales o violentas.',
        '• Usar textos o fotos de otros sin tener derecho a ello.',
        '• Jugar con dinero, apuestas o premios de valor.',
        '• Intentar entrar en grupos o cuentas ajenos, o estropear el servicio.',
        '• Cualquier otra cosa que sea ilegal.',
      ],
    },
    {
      titulo: 'Lo que escribes y subes',
      parrafos: [
        'Es tuyo, y tú respondes de ello. Nos permites guardarlo y enseñárselo a tu grupo, que es lo que hace falta para jugar.',
        'Quien administra un grupo puede corregir las frases y borrar los bingos. Quien lo creó puede también expulsar a alguien.',
      ],
    },
    {
      titulo: 'Avisar de un problema',
      parrafos: [
        `Si algo incumple estas normas o te perjudica, tengas cuenta o no, escribe a ${correo}. Di en qué grupo y bingo está, qué dice o qué se ve, y por qué no debería estar.`,
        'Una persona lo revisará. Podemos quitar el contenido o cerrar la cuenta de quien incumpla. Si te afecta a ti, te diremos el motivo y podrás responder para que lo revisemos otra vez.',
      ],
    },
    {
      titulo: 'Sin garantías',
      parrafos: [
        'Bingus es gratis y puede fallar, cambiar o cerrar. Si va a cerrar, intentaremos avisarte antes. Puedes borrar tu cuenta cuando quieras.',
        'Se aplica la ley española. Nada de lo que dicen estas normas te quita los derechos que te da la ley.',
      ],
    },
  ],
};
