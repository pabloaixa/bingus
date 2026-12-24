import type { Legales } from '.';
import { RESPONSABLE } from './responsable';

const { nombre, correo } = RESPONSABLE;

export const ca: Legales = {
  privacidad: [
    {
      titulo: 'Qui respon de les teves dades',
      parrafos: [`${nombre}, que ha creat Bingus com a projecte personal. Per a qualsevol cosa sobre les teves dades, escriu a ${correo}.`],
    },
    {
      titulo: 'Què guardem i per a què',
      parrafos: [
        '• El teu compte: correu, contrasenya i nom. Sense això no pots entrar. La contrasenya es guarda xifrada i ningú no la pot llegir.',
        '• La teva foto, només si la poses. La càmera i la galeria només es fan servir quan tries una foto.',
        '• Els teus grups: en quins ets, des de quan, el teu color i si els administres.',
        '• Els bingos: les seves frases, quines caselles vas marcar i quan.',
        '• Dades tècniques de les connexions, com l’adreça IP, l’hora i el tipus de dispositiu, perquè el servei funcioni i sigui segur.',
        '• Al teu dispositiu: la sessió oberta i l’idioma. No fem servir galetes de publicitat ni de seguiment.',
        'No hi ha anuncis ni estadístiques d’ús, no venem les teves dades i no prenem decisions automàtiques sobre tu.',
      ],
    },
    {
      titulo: 'Per què les podem fer servir',
      parrafos: [
        'Les dades del teu compte, els teus grups i els teus bingos calen per donar-te el servei que demanes en acceptar les normes d’ús. Les dades tècniques, i les de qui apareix en un bingo sense tenir compte, es tracten per interès legítim: mantenir l’app segura i permetre que un grup d’amics jugui.',
      ],
    },
    {
      titulo: 'Qui les pot veure',
      parrafos: [
        '• La gent dels teus grups veu el teu nom, la teva foto, el teu color i el que marques i, en acabar un bingo individual, quin cartró vas escriure. No veu el teu correu.',
        '• Una foto es pot obrir sense compte si se’n té l’adreça, que és llarga i aleatòria.',
        '• Supabase guarda les dades per encàrrec nostre, en servidors de Frankfurt (Alemanya). És una empresa de Singapur i, per donar suport, hi pot accedir des de fora de la Unió Europea, amb les clàusules de protecció que va aprovar la Comissió Europea.',
        '• GitHub, dels Estats Units, allotja el web i les baixades. Rep la teva adreça IP quan els visites i quan l’app busca una versió nova, i la tracta segons la seva pròpia política.',
        '• Les autoritats, només si la llei ens hi obliga.',
      ],
    },
    {
      titulo: 'Quant de temps',
      parrafos: [
        'Fins que esborris el teu compte, a El teu perfil › Esborrar el meu compte. En aquell moment s’esborren el teu correu, la teva contrasenya, el teu nom, la teva foto i la teva relació amb els grups. Les frases i les caselles marcades continuen al grup sense el teu nom, fins que algú esborri el bingo o el grup.',
        'Els registres tècnics de Supabase i GitHub caduquen sols, segons els seus terminis.',
      ],
    },
    {
      titulo: 'Els teus drets',
      parrafos: [
        `Pots demanar una còpia de les teves dades, corregir-les, esborrar-les, endur-te-les a un altre servei, limitar-ne l’ús o oposar-t’hi. Escriu a ${correo} i et contestarem en un mes com a màxim. També ho pots fer si no tens compte i apareixes en un bingo o en una foto.`,
        'Si creus que no ho hem fet bé, pots reclamar davant l’Agència Espanyola de Protecció de Dades: www.aepd.es.',
      ],
    },
    {
      titulo: 'Menors',
      parrafos: ['Bingus és per a persones de 14 anys o més. Si sabem que un compte és d’algú més jove, l’esborrarem.'],
    },
    {
      titulo: 'Canvis',
      parrafos: ['Si canvia alguna cosa important, t’ho ensenyarem a l’app abans que continuïs fent-la servir. Això és una traducció: en cas de dubte, val la versió en castellà.'],
    },
  ],
  normas: [
    {
      titulo: 'Què és Bingus',
      parrafos: [
        `Una app gratuïta per jugar amb els teus amics a bingos de frases. La manté ${nombre} com a projecte personal. En crear un compte acceptes aquestes normes.`,
      ],
    },
    { titulo: 'Qui la pot fer servir', parrafos: ['Persones de 14 anys o més, amb un compte propi i un correu seu.'] },
    {
      titulo: 'El que no es pot fer',
      parrafos: [
        '• Insultar, amenaçar, assetjar o discriminar ningú.',
        '• Explicar coses íntimes o falses d’altres persones.',
        '• Pujar fotos d’algú sense el seu permís, o fotos sexuals o violentes.',
        '• Fer servir textos o fotos d’altres sense tenir-hi dret.',
        '• Jugar amb diners, apostes o premis de valor.',
        '• Intentar entrar en grups o comptes d’altres, o fer malbé el servei.',
        '• Qualsevol altra cosa que sigui il·legal.',
      ],
    },
    {
      titulo: 'El que escrius i puges',
      parrafos: [
        'És teu, i tu en respons. Ens permets guardar-ho i ensenyar-ho al teu grup, que és el que cal per jugar.',
        'Qui administra un grup pot corregir les frases i esborrar els bingos. Qui el va crear també pot expulsar algú.',
      ],
    },
    {
      titulo: 'Avisar d’un problema',
      parrafos: [
        `Si alguna cosa incompleix aquestes normes o et perjudica, tinguis compte o no, escriu a ${correo}. Digues en quin grup i bingo és, què diu o què s’hi veu, i per què no hi hauria de ser.`,
        'Una persona ho revisarà. Podem treure el contingut o tancar el compte de qui incompleixi. Si t’afecta a tu, et direm el motiu i podràs respondre perquè ho tornem a revisar.',
      ],
    },
    {
      titulo: 'Sense garanties',
      parrafos: [
        'Bingus és gratis i pot fallar, canviar o tancar. Si ha de tancar, intentarem avisar-te abans. Pots esborrar el teu compte quan vulguis.',
        'S’aplica la llei espanyola. Res del que diuen aquestes normes et treu els drets que et dona la llei. Això és una traducció: en cas de dubte, val la versió en castellà.',
      ],
    },
  ],
};
