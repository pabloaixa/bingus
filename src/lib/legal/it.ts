import type { Legales } from '.';
import { RESPONSABLE } from './responsable';

const { nombre, correo } = RESPONSABLE;

export const it: Legales = {
  privacidad: [
    {
      titulo: 'Chi è responsabile dei tuoi dati',
      parrafos: [`${nombre}, che ha creato Bingus come progetto personale. Per qualsiasi cosa sui tuoi dati, scrivi a ${correo}.`],
    },
    {
      titulo: 'Che cosa conserviamo e perché',
      parrafos: [
        '• Il tuo account: email, password e nome. Senza non puoi entrare. La password è cifrata e nessuno può leggerla.',
        '• La tua foto, solo se la metti. La fotocamera e la galleria si usano solo quando scegli una foto.',
        '• I tuoi gruppi: quali sono, da quando ci sei, il tuo colore e se li amministri.',
        '• I bingo: le loro frasi, quali caselle hai segnato e quando.',
        '• Dati tecnici delle connessioni, come l’indirizzo IP, l’ora e il tipo di dispositivo, perché il servizio funzioni e sia sicuro.',
        '• Sul tuo dispositivo: la sessione aperta e la lingua. Non usiamo cookie pubblicitari o di tracciamento.',
        'Non ci sono annunci né statistiche d’uso, non vendiamo i tuoi dati e non prendiamo decisioni automatiche su di te.',
      ],
    },
    {
      titulo: 'Perché possiamo usarli',
      parrafos: [
        'I dati del tuo account, dei tuoi gruppi e dei tuoi bingo servono per darti il servizio che chiedi quando accetti le condizioni d’uso. I dati tecnici, e quelli di chi compare in un bingo senza avere un account, si trattano per interesse legittimo: mantenere l’app sicura e permettere a un gruppo di amici di giocare.',
      ],
    },
    {
      titulo: 'Chi può vederli',
      parrafos: [
        '• Le persone dei tuoi gruppi vedono il tuo nome, la tua foto, il tuo colore e quello che segni e, alla fine di un bingo individuale, quale cartella hai scritto. Non vedono la tua email.',
        '• Una foto si può aprire senza account se si ha il suo indirizzo, che è lungo e casuale.',
        '• Supabase conserva i dati per nostro conto, su server a Francoforte (Germania). È un’azienda di Singapore e, per dare assistenza, può accedervi da fuori dell’Unione europea, con le clausole di protezione approvate dalla Commissione europea.',
        '• GitHub, negli Stati Uniti, ospita il sito e i download. Riceve il tuo indirizzo IP quando li visiti e quando l’app cerca una nuova versione, e lo tratta secondo la propria informativa.',
        '• Le autorità, solo se la legge ci obbliga.',
      ],
    },
    {
      titulo: 'Per quanto tempo',
      parrafos: [
        'Finché non elimini il tuo account, in Il tuo profilo › Elimina il mio account. In quel momento si eliminano la tua email, la tua password, il tuo nome, la tua foto e il tuo legame con i gruppi. Le frasi e le caselle segnate restano nel gruppo senza il tuo nome, finché qualcuno non elimina il bingo o il gruppo.',
        'I registri tecnici di Supabase e GitHub scadono da soli, secondo i loro termini.',
      ],
    },
    {
      titulo: 'I tuoi diritti',
      parrafos: [
        `Puoi chiedere una copia dei tuoi dati, correggerli, eliminarli, portarli in un altro servizio, limitarne l’uso o opporti. Scrivi a ${correo} e ti risponderemo al massimo entro un mese. Puoi farlo anche se non hai un account e compari in un bingo o in una foto.`,
        'Se pensi che non l’abbiamo fatto bene, puoi presentare un reclamo all’Agenzia spagnola per la protezione dei dati (www.aepd.es) o all’autorità del tuo Paese.',
      ],
    },
    {
      titulo: 'Minori',
      parrafos: ['Bingus è per persone dai 14 anni in su. Se veniamo a sapere che un account è di qualcuno più giovane, lo elimineremo.'],
    },
    {
      titulo: 'Modifiche',
      parrafos: ['Se cambia qualcosa di importante, te lo mostreremo nell’app prima che tu continui a usarla. Questa è una traduzione: in caso di dubbio, vale la versione spagnola.'],
    },
  ],
  normas: [
    {
      titulo: 'Che cos’è Bingus',
      parrafos: [
        `Un’app gratuita per giocare con i tuoi amici a bingo di frasi. La gestisce ${nombre} come progetto personale. Creando un account accetti queste condizioni.`,
      ],
    },
    { titulo: 'Chi può usarla', parrafos: ['Persone dai 14 anni in su, con un account proprio e la propria email.'] },
    {
      titulo: 'Che cosa non si può fare',
      parrafos: [
        '• Insultare, minacciare, molestare o discriminare qualcuno.',
        '• Raccontare cose intime o false su altre persone.',
        '• Caricare foto di qualcuno senza il suo permesso, o foto sessuali o violente.',
        '• Usare testi o foto di altri senza averne il diritto.',
        '• Giocare con soldi, scommesse o premi di valore.',
        '• Cercare di entrare in gruppi o account altrui, o danneggiare il servizio.',
        '• Qualsiasi altra cosa illegale.',
      ],
    },
    {
      titulo: 'Quello che scrivi e carichi',
      parrafos: [
        'È tuo, e ne rispondi tu. Ci permetti di conservarlo e di mostrarlo al tuo gruppo, che è ciò che serve per giocare.',
        'Chi amministra un gruppo può correggere le frasi ed eliminare i bingo. Chi l’ha creato può anche espellere qualcuno.',
      ],
    },
    {
      titulo: 'Segnalare un problema',
      parrafos: [
        `Se qualcosa viola queste condizioni o ti danneggia, che tu abbia un account o no, scrivi a ${correo}. Di’ in quale gruppo e bingo si trova, che cosa dice o mostra, e perché non dovrebbe esserci.`,
        'Una persona lo esaminerà. Possiamo togliere il contenuto o chiudere l’account di chi non rispetta le condizioni. Se riguarda te, ti diremo il motivo e potrai rispondere perché lo riesaminiamo.',
      ],
    },
    {
      titulo: 'Nessuna garanzia',
      parrafos: [
        'Bingus è gratis e può non funzionare, cambiare o chiudere. Se dovrà chiudere, cercheremo di avvisarti prima. Puoi eliminare il tuo account quando vuoi.',
        'Si applica la legge spagnola. Niente di quanto dicono queste condizioni ti toglie i diritti che ti dà la legge. Questa è una traduzione: in caso di dubbio, vale la versione spagnola.',
      ],
    },
  ],
};
