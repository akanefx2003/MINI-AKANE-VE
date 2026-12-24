// lib/pp.js — fetch and send a profile picture

export default async function sendPP(client, chat, message, jids, caption, mentions = []) {
    let reason = 'no picture';

    for (const jid of [...new Set(jids.filter(Boolean))]) {
        for (const type of ['image', 'preview']) {
            try {
                console.log('[PP] trying:', jid, type);
                const url = await client.profilePictureUrl(jid, type, 10000);
                if (!url) continue;

                const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
                if (!res.ok) throw new Error('download ' + res.status);
                const image = Buffer.from(await res.arrayBuffer());

                // thumbnail = the 'preview' version of the picture (avoids depending on sharp)
                let thumb;
                try {
                    const small = await client.profilePictureUrl(jid, 'preview', 10000);
                    const r = await fetch(small, { signal: AbortSignal.timeout(10000) });
                    if (r.ok) thumb = Buffer.from(await r.arrayBuffer());
                } catch {}

                const content = { image, caption, mentions, mimetype: 'image/jpeg' };
                if (thumb) Object.assign(content, { jpegThumbnail: thumb.toString('base64'), width: 640, height: 640 });

                const sent = await client.sendMessage(chat, content, { quoted: message });
                console.log('[PP] sent:', image.length, 'bytes | thumbnail:', !!thumb, '| id:', sent?.key?.id);

                // log WhatsApp's reply for this message
                const watch = (updates) => {
                    for (const u of updates) {
                        if (u.key?.id === sent?.key?.id) console.log('[PP] status:', JSON.stringify(u.update));
                    }
                };
                client.ev.on('messages.update', watch);
                setTimeout(() => client.ev.off('messages.update', watch), 30000);
                return;
            } catch (e) {
                reason = e.message;
                console.error('[PP]:', jid, type, e.message);
            }
        }
    }

    await client.sendMessage(chat, { text: `> *Picture not found.*\nReason: ${reason}` }, { quoted: message });
}
