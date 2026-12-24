// plugins/getgpp.js
// {prefix}getgpp  -> current group's picture
import sendPP from '../lib/pp.js';

export default {
    name: 'getgpp',
    version: '2.0.0',
    description: 'Get the group picture',
    commands: ['getgpp'],
    category: 'groupe',

    async handler(client, message) {
        const chat = message.key.remoteJid;
        if (!chat.endsWith('@g.us')) {
            return client.sendMessage(chat, { text: '> *Group only command.*' }, { quoted: message });
        }
        await sendPP(client, chat, message, [chat], '> *Group picture*');
    }
};
