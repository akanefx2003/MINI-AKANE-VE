// plugins/block.js
// {prefix}block      (reply, mention, number, or alone in DM)
// {prefix}blocklist  -> list of blocked numbers

const num = (jid) => (jid || '').split('@')[0].split(':')[0];

// number <-> LID: WhatsApp sometimes wants one, sometimes the other
async function ids(client, jid) {
    try {
        const r = await client.findUserId(jid);
        return { lid: r?.lid, pn: r?.phoneNumber };
    } catch { return {}; }
}

export default {
    name: 'block',
    version: '1.0.0',
    description: 'Block a number and show the blocked list',
    commands: ['block', 'blocklist'],
    category: 'settings',

    async handler(client, message, args) {
        const chat = message.key.remoteJid;
        const say = (text, extra = {}) => client.sendMessage(chat, { text, ...extra }, { quoted: message });
        if (!message.key.fromMe) return say('> *Owner only command.*');

        const text = message.message?.conversation || message.message?.extendedTextMessage?.text || '';

        if (/blocklist/i.test(text.trim().split(/\s+/)[0])) {
            const list = (await client.fetchBlocklist()).filter(Boolean);
            if (!list.length) return say('> *No blocked numbers.*');
            const jids = [];
            for (const j of list) {
                jids.push(j.endsWith('@lid') ? (await ids(client, j)).pn || j : j);
            }
            return say(
                `*BLOCKED (${jids.length})*\n` + jids.map((j) => `• @${num(j)}`).join('\n'),
                { mentions: jids }
            );
        }

        const ctx = message.message?.extendedTextMessage?.contextInfo || {};
        const typed = args.join('').replace(/\D/g, '');
        const target = ctx.mentionedJid?.[0]
            || (typed.length >= 8 ? `${typed}@s.whatsapp.net` : null)
            || ctx.participant
            || (chat.endsWith('@g.us') ? null : chat);

        if (!target) return say('> *Reply to a message or give a number.*');

        const { lid, pn } = await ids(client, target);
        const candidates = [...new Set([target, lid, pn].filter(Boolean))];
        const me = [client.user?.id, client.user?.lid].filter(Boolean).map(num);
        if (candidates.some((c) => me.includes(num(c)))) return say('> *You cannot block yourself.*');

        let error;
        for (const jid of candidates) {
            try {
                await client.updateBlockStatus(jid, 'block');
                return say(`> *@${num(pn || target)} blocked.*`, { mentions: [pn || target] });
            } catch (e) { error = e; }
        }
        console.error('[BLOCK]:', error?.message);
        return say('> *Unable to block this number.*');
    }
};
