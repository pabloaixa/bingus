import type { Legales } from '.';
import { RESPONSABLE } from './responsable';

const { nombre, correo } = RESPONSABLE;

export const pt: Legales = {
  privacidad: [
    {
      titulo: 'Quem responde pelos teus dados',
      parrafos: [`${nombre}, que criou o Bingus como projeto pessoal. Para qualquer assunto sobre os teus dados, escreve para ${correo}.`],
    },
    {
      titulo: 'O que guardamos e para quê',
      parrafos: [
        '• A tua conta: email, palavra-passe e nome. Sem eles não podes entrar. A palavra-passe é guardada cifrada e ninguém a pode ler.',
        '• A tua foto, só se a puseres. A câmara e a galeria só são usadas quando escolhes uma foto.',
        '• Os teus grupos: em quais estás, desde quando, a tua cor e se os administras.',
        '• Os bingos: as suas frases, que casas marcaste e quando.',
        '• Dados técnicos das ligações, como o endereço IP, a hora e o tipo de dispositivo, para que o serviço funcione e seja seguro.',
        '• No teu dispositivo: a sessão aberta e a língua. Não usamos cookies de publicidade nem de rastreio.',
        'Não há anúncios nem estatísticas de utilização, não vendemos os teus dados e não tomamos decisões automáticas sobre ti.',
      ],
    },
    {
      titulo: 'Porque os podemos usar',
      parrafos: [
        'Os dados da tua conta, dos teus grupos e dos teus bingos são necessários para te dar o serviço que pedes ao aceitar as regras de utilização. Os dados técnicos, e os de quem aparece num bingo sem ter conta, são tratados por interesse legítimo: manter a app segura e permitir que um grupo de amigos jogue.',
      ],
    },
    {
      titulo: 'Quem os pode ver',
      parrafos: [
        '• As pessoas dos teus grupos veem o teu nome, a tua foto, a tua cor e o que marcas e, no fim de um bingo individual, que cartão escreveste. Não veem o teu email.',
        '• Uma foto pode ser aberta sem conta por quem tiver o seu endereço, que é longo e aleatório.',
        '• A Supabase guarda os dados por nossa conta, em servidores em Frankfurt (Alemanha). É uma empresa de Singapura e, para dar suporte, pode aceder-lhes de fora da União Europeia, com as cláusulas de proteção aprovadas pela Comissão Europeia.',
        '• A GitHub, dos Estados Unidos, aloja o site e as transferências. Recebe o teu endereço IP quando os visitas e quando a app procura uma versão nova, e trata-o segundo a sua própria política.',
        '• As autoridades, só se a lei nos obrigar.',
      ],
    },
    {
      titulo: 'Durante quanto tempo',
      parrafos: [
        'Até apagares a tua conta, em O teu perfil › Apagar a minha conta. Nesse momento são apagados o teu email, a tua palavra-passe, o teu nome, a tua foto e a tua ligação aos grupos. As frases e as casas marcadas ficam no grupo sem o teu nome, até alguém apagar o bingo ou o grupo.',
        'Os registos técnicos da Supabase e da GitHub expiram sozinhos, segundo os seus prazos.',
      ],
    },
    {
      titulo: 'Os teus direitos',
      parrafos: [
        `Podes pedir uma cópia dos teus dados, corrigi-los, apagá-los, levá-los para outro serviço, limitar o seu uso ou opor-te a ele. Escreve para ${correo} e respondemos no prazo máximo de um mês. Também o podes fazer se não tiveres conta e apareceres num bingo ou numa foto.`,
        'Se achares que não o fizemos bem, podes reclamar junto da Agência Espanhola de Proteção de Dados (www.aepd.es) ou da autoridade do teu país.',
      ],
    },
    {
      titulo: 'Menores',
      parrafos: ['O Bingus é para pessoas com 14 anos ou mais. Se soubermos que uma conta é de alguém mais novo, vamos apagá-la.'],
    },
    {
      titulo: 'Alterações',
      parrafos: ['Se mudar algo importante, vamos mostrar-to na app antes de continuares a usá-la. Isto é uma tradução: em caso de dúvida, vale a versão espanhola.'],
    },
  ],
  normas: [
    {
      titulo: 'O que é o Bingus',
      parrafos: [
        `Uma app gratuita para jogar com os teus amigos a bingos de frases. É mantida por ${nombre} como projeto pessoal. Ao criar uma conta aceitas estas regras.`,
      ],
    },
    { titulo: 'Quem a pode usar', parrafos: ['Pessoas com 14 anos ou mais, com uma conta própria e um email seu.'] },
    {
      titulo: 'O que não se pode fazer',
      parrafos: [
        '• Insultar, ameaçar, assediar ou discriminar alguém.',
        '• Contar coisas íntimas ou falsas de outras pessoas.',
        '• Publicar fotos de alguém sem a sua autorização, ou fotos sexuais ou violentas.',
        '• Usar textos ou fotos de outros sem ter esse direito.',
        '• Jogar com dinheiro, apostas ou prémios de valor.',
        '• Tentar entrar em grupos ou contas alheios, ou estragar o serviço.',
        '• Qualquer outra coisa que seja ilegal.',
      ],
    },
    {
      titulo: 'O que escreves e publicas',
      parrafos: [
        'É teu, e és tu que respondes por isso. Permites-nos guardá-lo e mostrá-lo ao teu grupo, que é o necessário para jogar.',
        'Quem administra um grupo pode corrigir as frases e apagar os bingos. Quem o criou também pode expulsar alguém.',
      ],
    },
    {
      titulo: 'Comunicar um problema',
      parrafos: [
        `Se algo não cumprir estas regras ou te prejudicar, tenhas conta ou não, escreve para ${correo}. Diz em que grupo e bingo está, o que diz ou o que se vê, e porque não devia estar lá.`,
        'Uma pessoa vai analisá-lo. Podemos retirar o conteúdo ou fechar a conta de quem não cumprir. Se te afetar a ti, dizemos-te o motivo e podes responder para que o analisemos outra vez.',
      ],
    },
    {
      titulo: 'Sem garantias',
      parrafos: [
        'O Bingus é grátis e pode falhar, mudar ou fechar. Se for fechar, tentaremos avisar-te antes. Podes apagar a tua conta quando quiseres.',
        'Aplica-se a lei espanhola. Nada do que dizem estas regras te tira os direitos que a lei te dá. Isto é uma tradução: em caso de dúvida, vale a versão espanhola.',
      ],
    },
  ],
};
