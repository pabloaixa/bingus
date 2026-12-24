import type { Legales } from '.';
import { RESPONSABLE } from './responsable';

const { nombre, correo } = RESPONSABLE;

export const fr: Legales = {
  privacidad: [
    {
      titulo: 'Qui est responsable de tes données',
      parrafos: [`${nombre}, qui a créé Bingus comme projet personnel. Pour toute question sur tes données, écris à ${correo}.`],
    },
    {
      titulo: 'Ce que nous gardons et pourquoi',
      parrafos: [
        '• Ton compte : adresse e-mail, mot de passe et nom. Sans eux, tu ne peux pas te connecter. Le mot de passe est chiffré et personne ne peut le lire.',
        '• Ta photo, seulement si tu en mets une. L’appareil photo et la galerie ne servent que quand tu choisis une photo.',
        '• Tes groupes : lesquels, depuis quand, ta couleur et si tu les administres.',
        '• Les bingos : leurs phrases, les cases que tu as cochées et quand.',
        '• Des données techniques de connexion, comme l’adresse IP, l’heure et le type d’appareil, pour que le service fonctionne et soit sûr.',
        '• Sur ton appareil : ta session ouverte et ta langue. Nous n’utilisons pas de cookies publicitaires ni de suivi.',
        'Il n’y a ni publicité ni statistiques d’utilisation, nous ne vendons pas tes données et nous ne prenons aucune décision automatique à ton sujet.',
      ],
    },
    {
      titulo: 'Pourquoi nous pouvons les utiliser',
      parrafos: [
        'Les données de ton compte, de tes groupes et de tes bingos sont nécessaires pour te fournir le service que tu demandes en acceptant les conditions d’utilisation. Les données techniques, et celles des personnes qui apparaissent dans un bingo sans avoir de compte, sont traitées par intérêt légitime : garder l’app sûre et permettre à un groupe d’amis de jouer.',
      ],
    },
    {
      titulo: 'Qui peut les voir',
      parrafos: [
        '• Les membres de tes groupes voient ton nom, ta photo, ta couleur et ce que tu coches et, à la fin d’un bingo individuel, quelle grille tu as écrite. Ils ne voient pas ton adresse e-mail.',
        '• Une photo peut être ouverte sans compte par quiconque a son adresse, qui est longue et aléatoire.',
        '• Supabase conserve les données pour nous, sur des serveurs à Francfort (Allemagne). C’est une entreprise de Singapour qui, pour l’assistance, peut y accéder depuis l’extérieur de l’Union européenne, avec les clauses de protection approuvées par la Commission européenne.',
        '• GitHub, aux États-Unis, héberge le site et les téléchargements. Il reçoit ton adresse IP quand tu les visites et quand l’app cherche une nouvelle version, et la traite selon sa propre politique.',
        '• Les autorités, uniquement si la loi nous y oblige.',
      ],
    },
    {
      titulo: 'Combien de temps',
      parrafos: [
        'Jusqu’à ce que tu supprimes ton compte, dans Ton profil › Supprimer mon compte. Ton adresse, ton mot de passe, ton nom, ta photo et ton lien avec les groupes sont alors supprimés. Les phrases et les cases cochées restent dans le groupe sans ton nom, jusqu’à ce que quelqu’un supprime le bingo ou le groupe.',
        'Les journaux techniques de Supabase et de GitHub expirent d’eux-mêmes, selon leurs propres délais.',
      ],
    },
    {
      titulo: 'Tes droits',
      parrafos: [
        `Tu peux demander une copie de tes données, les corriger, les supprimer, les emporter vers un autre service, limiter leur utilisation ou t’y opposer. Écris à ${correo} : nous te répondrons en un mois au maximum. Tu peux aussi le faire si tu n’as pas de compte et que tu apparais dans un bingo ou sur une photo.`,
        'Si tu penses que nous ne l’avons pas bien fait, tu peux réclamer auprès de l’Agence espagnole de protection des données (www.aepd.es) ou de l’autorité de ton pays.',
      ],
    },
    {
      titulo: 'Mineurs',
      parrafos: ['Bingus s’adresse aux personnes de 14 ans ou plus. Si nous apprenons qu’un compte appartient à quelqu’un de plus jeune, nous le supprimerons.'],
    },
    {
      titulo: 'Changements',
      parrafos: ['Si quelque chose d’important change, nous te le montrerons dans l’app avant que tu continues à l’utiliser. Ceci est une traduction : en cas de doute, la version espagnole s’applique.'],
    },
  ],
  normas: [
    {
      titulo: 'Ce qu’est Bingus',
      parrafos: [
        `Une app gratuite pour jouer avec tes amis à des bingos de phrases. ${nombre} s’en occupe comme projet personnel. En créant un compte, tu acceptes ces conditions.`,
      ],
    },
    { titulo: 'Qui peut l’utiliser', parrafos: ['Les personnes de 14 ans ou plus, avec leur propre compte et leur propre adresse e-mail.'] },
    {
      titulo: 'Ce qui est interdit',
      parrafos: [
        '• Insulter, menacer, harceler ou discriminer quelqu’un.',
        '• Raconter des choses intimes ou fausses sur d’autres personnes.',
        '• Publier des photos de quelqu’un sans son accord, ou des photos sexuelles ou violentes.',
        '• Utiliser des textes ou des photos d’autrui sans en avoir le droit.',
        '• Jouer pour de l’argent, des paris ou des prix de valeur.',
        '• Essayer d’entrer dans les groupes ou les comptes des autres, ou abîmer le service.',
        '• Toute autre chose illégale.',
      ],
    },
    {
      titulo: 'Ce que tu écris et publies',
      parrafos: [
        'Cela t’appartient, et tu en es responsable. Tu nous permets de le conserver et de le montrer à ton groupe, ce qu’il faut pour jouer.',
        'Qui administre un groupe peut corriger les phrases et supprimer les bingos. Qui l’a créé peut aussi exclure quelqu’un.',
      ],
    },
    {
      titulo: 'Signaler un problème',
      parrafos: [
        `Si quelque chose enfreint ces conditions ou te porte tort, que tu aies un compte ou non, écris à ${correo}. Dis dans quel groupe et quel bingo cela se trouve, ce qu’on y lit ou voit, et pourquoi cela ne devrait pas y être.`,
        'Une personne l’examinera. Nous pouvons retirer le contenu ou fermer le compte de qui enfreint les conditions. Si cela te concerne, nous te dirons pourquoi et tu pourras répondre pour que nous l’examinions à nouveau.',
      ],
    },
    {
      titulo: 'Sans garantie',
      parrafos: [
        'Bingus est gratuit et peut tomber en panne, changer ou fermer. S’il doit fermer, nous essaierons de te prévenir avant. Tu peux supprimer ton compte quand tu veux.',
        'La loi espagnole s’applique. Rien dans ces conditions ne t’enlève les droits que la loi te donne. Ceci est une traduction : en cas de doute, la version espagnole s’applique.',
      ],
    },
  ],
};
