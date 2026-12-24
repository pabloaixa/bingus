import type { Legales } from '.';
import { RESPONSABLE } from './responsable';

const { nombre, correo } = RESPONSABLE;

export const en: Legales = {
  privacidad: [
    {
      titulo: 'Who is responsible for your data',
      parrafos: [`${nombre}, who created Bingus as a personal project. For anything about your data, write to ${correo}.`],
    },
    {
      titulo: 'What we keep and why',
      parrafos: [
        '• Your account: email, password and name. You can’t log in without them. Your password is stored encrypted and nobody can read it.',
        '• Your photo, only if you add one. The camera and gallery are used only when you choose a photo.',
        '• Your groups: which ones you’re in, since when, your colour and whether you manage them.',
        '• The bingos: their phrases, which squares you marked and when.',
        '• Technical connection data, such as your IP address, the time and the type of device, to keep the service working and secure.',
        '• On your device: your open session and your language. We don’t use advertising or tracking cookies.',
        'There are no ads or usage statistics, we don’t sell your data and we don’t make automated decisions about you.',
      ],
    },
    {
      titulo: 'Why we’re allowed to use it',
      parrafos: [
        'We need the data about your account, groups and bingos to give you the service you ask for when you accept the terms of use. Technical data, and data about people who appear in a bingo without having an account, is used on the basis of legitimate interest: keeping the app secure and letting a group of friends play.',
      ],
    },
    {
      titulo: 'Who can see it',
      parrafos: [
        '• People in your groups see your name, photo, colour, what you mark and, once an individual bingo is over, which card you wrote. They don’t see your email.',
        '• A photo can be opened without an account by anyone who has its address, which is long and random.',
        '• Supabase stores the data on our behalf, on servers in Frankfurt (Germany). It is a Singapore company and, to provide support, may access it from outside the European Union, under the protection clauses approved by the European Commission.',
        '• GitHub, in the United States, hosts the website and the downloads. It receives your IP address when you visit them and when the app looks for a new version, and handles it under its own policy.',
        '• The authorities, only if the law requires us to.',
      ],
    },
    {
      titulo: 'How long',
      parrafos: [
        'Until you delete your account, in Your profile › Delete my account. Your email, password, name, photo and links to your groups are deleted at that moment. Phrases and marked squares stay in the group without your name until someone deletes the bingo or the group.',
        'Supabase’s and GitHub’s technical logs expire on their own, following their own time limits.',
      ],
    },
    {
      titulo: 'Your rights',
      parrafos: [
        `You can ask for a copy of your data, correct it, delete it, take it to another service, restrict its use or object to it. Write to ${correo} and we’ll answer within one month. You can also do this if you don’t have an account and appear in a bingo or a photo.`,
        'If you think we haven’t done it right, you can complain to the Spanish Data Protection Agency (www.aepd.es) or to the authority in your country.',
      ],
    },
    {
      titulo: 'Minors',
      parrafos: ['Bingus is for people aged 14 or over. If we learn that an account belongs to someone younger, we will delete it.'],
    },
    {
      titulo: 'Changes',
      parrafos: ['If something important changes, we’ll show you in the app before you go on using it. This is a translation: if in doubt, the Spanish version applies.'],
    },
  ],
  normas: [
    {
      titulo: 'What Bingus is',
      parrafos: [
        `A free app for playing phrase bingo with your friends. ${nombre} runs it as a personal project. By creating an account you accept these terms.`,
      ],
    },
    { titulo: 'Who can use it', parrafos: ['People aged 14 or over, with their own account and their own email address.'] },
    {
      titulo: 'What you can’t do',
      parrafos: [
        '• Insult, threaten, harass or discriminate against anyone.',
        '• Share private or false things about other people.',
        '• Upload photos of someone without their permission, or sexual or violent photos.',
        '• Use other people’s texts or photos without having the right to.',
        '• Play for money, bets or valuable prizes.',
        '• Try to get into other people’s groups or accounts, or damage the service.',
        '• Anything else that is illegal.',
      ],
    },
    {
      titulo: 'What you write and upload',
      parrafos: [
        'It’s yours, and you’re responsible for it. You allow us to store it and show it to your group, which is what’s needed to play.',
        'Anyone who manages a group can correct phrases and delete bingos. The person who created it can also remove someone.',
      ],
    },
    {
      titulo: 'Reporting a problem',
      parrafos: [
        `If something breaks these terms or harms you, whether or not you have an account, write to ${correo}. Say which group and bingo it’s in, what it says or shows, and why it shouldn’t be there.`,
        'A person will review it. We may remove the content or close the account of whoever breaks the terms. If it affects you, we’ll tell you why, and you can reply so that we look at it again.',
      ],
    },
    {
      titulo: 'No guarantees',
      parrafos: [
        'Bingus is free and may fail, change or close. If it’s going to close, we’ll try to tell you beforehand. You can delete your account whenever you like.',
        'Spanish law applies. Nothing in these terms takes away the rights the law gives you. This is a translation: if in doubt, the Spanish version applies.',
      ],
    },
  ],
};
