// plugins/del.js
//
//   {prefix}del              (as a reply) -> deletes that message
//   {prefix}delall @member   (or as a reply) -> deletes all their stored messages

const MAX_STORE = 1000; // stored messages per group

const _history = new Map(); // group -> [{ key, ids }]

const _num      = (jid) => (jid || '').split('@')[0].split(':')[0].replace(/\D/g, '');
const _ids      = (p) => [p.id, p.lid, p.phoneNumber].filter(Boolean).map(_num);
const _isAdminP = (p) => p.admin === 'admin' || p.admin === 'superadmin';
const _sleep    = (ms) => new Promise((r) => setTimeout(r, ms));

const say = (client, chat, text) => client.sendMessage(chat, { text }).catch(() => {});

const _text = (m) => m.message?.conversation || m.message?.extendedTextMessage?.text || '';

async function _del(client, chat, key) {
    try { await client.sendMessage(chat, { delete: key }); return true; }
    catch (e) { console.error('[DEL]:', e.message); return false; }
}

export default {
    name: 'del',
    version: '1.0.0',
    description: 'Deletes a member\'s messages',
    commands: ['del', 'delall'],
    category: 'groupe',

    // Remembers who sent what, for "delall"
    async onMessage(client, message) {
        const key = message.key;
        const chat = key?.remoteJid;
        const m = message.message;
        if (!chat?.endsWith('@g.us') || !m || m.reactionMessage || m.protocolMessage) return;

        const list = _history.get(chat) || [];
        if (list.some((x) => x.key.id === key.id)) return;
        const ids = [key.participant, key.participantAlt].filter(Boolean).map(_num);
        list.push({ key, ids });
        if (list.length > MAX_STORE) list.shift();
        _history.set(chat, list);
    },

    async handler(client, message) {
        const chat = message.key.remoteJid;
        if (!chat.endsWith('@g.us')) return say(client, chat, '> *This command only works in groups.*');

        let meta;
        try { meta = await client.groupMetadata(chat); } catch { return; }

        const botNums    = [client.user?.id, client.user?.lid].filter(Boolean).map(_num);
        const senderNums = [message.key.participant, message.key.participantAlt].filter(Boolean).map(_num);
        const admins     = meta.participants.filter(_isAdminP);

        const allowed  = message.key.fromMe || admins.some((p) => _ids(p).some((n) => senderNums.includes(n)));
        const botAdmin = admins.some((p) => _ids(p).some((n) => botNums.includes(n)));

        if (!allowed) return say(client, chat, '> *This command is for admins only.*');
        if (!botAdmin) return say(client, chat, '> *I am not an admin in this group.*');

        const ctx    = message.message?.extendedTextMessage?.contextInfo || {};
        const all    = /delall/i.test(_text(message).trim().split(/\s+/)[0]);
        const target = all ? (ctx.mentionedJid?.[0] || ctx.participant) : ctx.participant;

        const quoted = ctx.stanzaId && {
            remoteJid: chat,
            id: ctx.stanzaId,
            participant: ctx.participant,
            fromMe: botNums.includes(_num(ctx.participant))
        };

        // del: a single message
        if (!all) {
            if (!quoted) return say(client, chat, '> *Reply to the message you want to delete.*');
            await _del(client, chat, quoted);
            return _del(client, chat, message.key);
        }

        // delall: all of the person's messages
        if (!target) return say(client, chat, '> *Mention the person or reply to their message.*');

        const member = meta.participants.find((p) => _ids(p).includes(_num(target)));
        const targetNums = member ? _ids(member) : [_num(target)];

        const list = _history.get(chat) || [];
        const keys = list
            .filter((x) => x.key.id !== message.key.id && x.ids.some((n) => targetNums.includes(n)))
            .map((x) => x.key);

        // The quoted message, even if it was sent before startup
        if (quoted && targetNums.includes(_num(ctx.participant)) && !keys.some((k) => k.id === quoted.id)) {
            keys.push(quoted);
        }

        const done = new Set();
        for (const key of keys) {
            if (await _del(client, chat, key)) done.add(key.id);
            await _sleep(700);
        }
        _history.set(chat, (_history.get(chat) || []).filter((x) => !done.has(x.key.id)));

        return _del(client, chat, message.key);
    }
};
