// plugins/getpp.js
// {prefix}getpp  (reply, mention, number, or alone)
import sendPP from '../lib/pp.js';

const num = (jid) => (jid || '').split('@')[0].split(':')[0];

export default {
    name: 'getpp',
    version: '2.0.0',
    description: 'Get a person\'s profile picture',
    commands: ['getpp'],
    category: 'settings',

    async handler(client, message, args) {
        const chat = message.key.remoteJid;
        const ctx = message.message?.extendedTextMessage?.contextInfo || {};
        const typed = args.join('').replace(/\D/g, '');

        const target = ctx.mentionedJid?.[0]
            || (typed.length >= 8 ? `${typed}@s.whatsapp.net` : null)
            || ctx.participant
            || (chat.endsWith('@g.us') ? message.key.participant : chat);

        // also try the other identifier (number <-> LID)
        let other = {};
        try { other = await client.findUserId(target); } catch {}

        await sendPP(client, chat, message, [target, other?.phoneNumber, other?.lid], `> *@${num(target)}'s picture*`, [target]);
    }
};
