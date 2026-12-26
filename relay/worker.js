/* Relay between the chat of the site and the WhatsApp of a specialist.
   Visitor -> POST /ask -> WhatsApp message to the specialist.
   Specialist answers in WhatsApp -> POST /whatsapp (Meta webhook) -> GET /replies -> chat.
   The specialist's number is a secret of this worker and never reaches the site. */

const DAY = 24 * 3600e3, KEEP = DAY, MAX_LENGTH = 600;
/* "+216 …", "00216…" and "216…" are the same number for WhatsApp */
const digits = (number) => String(number || '').replace(/\D/g, '').replace(/^00/, '');
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers } });

async function signed(body, header, secret) {
    const given = /^sha256=([0-9a-f]{64})$/.exec(header || '')?.[1];
    if (!given || !secret) return false;
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    return crypto.subtle.verify('HMAC', key, Uint8Array.from(given.match(/../g), (pair) => parseInt(pair, 16)), body);
}

/* page to check the installation from a phone: says what is filled in, never the values */
function checkPage(env, address) {
    const items = { SPECIALIST: 'Numéro WhatsApp du spécialiste', PHONE_NUMBER_ID: 'Identifiant du numéro d’envoi', WHATSAPP_TOKEN: 'Jeton WhatsApp', APP_SECRET: 'Clé secrète de l’application', VERIFY_TOKEN: 'Mot de passe du webhook' };
    const rows = Object.entries(items).map(([name, label]) => `<li>${env[name] ? '✅' : '❌ À remplir :'} ${label} <small>(${name})</small></li>`).join('');
    return new Response(`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Relais du chat</title>
<body style="font:18px/1.6 system-ui;max-width:36rem;margin:2rem auto;padding:0 1rem"><h1>Relais du chat</h1><ul style="list-style:none;padding:0">${rows}</ul>
<p>Adresse à copier dans Meta (URL de rappel) :<br><code style="overflow-wrap:anywhere">${address}/whatsapp</code></p></body></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

export default {
    async fetch(request, env) {
        const { pathname, searchParams } = new URL(request.url), desk = () => env.DESK.get(env.DESK.idFromName('desk'));
        if (pathname === '/whatsapp') {
            if (request.method === 'GET') {
                const known = env.VERIFY_TOKEN && searchParams.get('hub.verify_token') === env.VERIFY_TOKEN;
                return known ? new Response(searchParams.get('hub.challenge')) : new Response('Forbidden', { status: 403 });
            }
            const body = await request.arrayBuffer();
            if (!await signed(body, request.headers.get('X-Hub-Signature-256'), env.APP_SECRET)) return new Response('Forbidden', { status: 403 });
            return desk().fetch('https://desk/whatsapp', { method: 'POST', body });
        }
        if (pathname === '/' && request.method === 'GET') return checkPage(env, new URL(request.url).origin);
        const origin = request.headers.get('Origin');
        if (!(env.ORIGINS || '').split(',').map((item) => item.trim()).includes(origin)) return new Response('Forbidden', { status: 403 });
        const cors = { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' };
        if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Max-Age': '86400' } });
        let reply;
        if (pathname === '/ask' && request.method === 'POST') {
            if (Number(request.headers.get('Content-Length')) > 8000) return json({ error: 'too long' }, 413, cors);
            reply = await desk().fetch('https://desk/ask', { method: 'POST', body: await request.text(), headers: { 'X-Visitor': request.headers.get('CF-Connecting-IP') || '' } });
        } else if (pathname === '/replies' && request.method === 'GET') reply = await desk().fetch('https://desk/replies?' + searchParams);
        else return json({ error: 'not found' }, 404, cors);
        return new Response(reply.body, { status: reply.status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors } });
    }
};

/* One object keeps the open conversations: `talk:<id>` = { code, lang, seen, replies }. */
export class Desk {
    constructor(state, env) { this.store = state.storage; this.env = env; this.recent = new Map(); }

    async fetch(request) {
        const url = new URL(request.url);
        if (url.pathname === '/ask') return this.ask(await request.json().catch(() => null), request.headers.get('X-Visitor'));
        if (url.pathname === '/replies') return this.replies(url.searchParams.get('id'), Number(url.searchParams.get('after')) || 0);
        return this.received(await request.json());
    }

    /* 6 messages a minute for a visitor, and a daily ceiling to protect the specialist's phone */
    async allowed(visitor) {
        const now = Date.now(), times = (this.recent.get(visitor) || []).filter((at) => now - at < 60e3);
        if (this.recent.size > 500) this.recent.clear();
        this.recent.set(visitor, [...times, now]);
        const day = new Date().toISOString().slice(0, 10), count = await this.store.get('count') || {};
        const used = count.day === day ? count.used : 0;
        if (times.length >= 6 || used >= (Number(this.env.DAILY_LIMIT) || 200)) return false;
        await this.store.put('count', { day, used: used + 1 });
        return true;
    }

    async ask(data, visitor) {
        const question = typeof data?.question === 'string' ? data.question.trim().slice(0, MAX_LENGTH) : '';
        if (!question || !/^[0-9a-f-]{36}$/.test(data.id)) return json({ error: 'invalid' }, 400);
        if (!await this.allowed(visitor)) return json({ error: 'busy' }, 429);
        const key = 'talk:' + data.id;
        let talk = await this.store.get(key);
        if (!talk) {
            const code = (await this.store.get('last-code') || 0) % 999 + 1;
            await this.store.put('last-code', code);
            talk = { code, lang: ['fr', 'en', 'ar'].includes(data.lang) ? data.lang : 'fr', replies: [] };
        }
        talk.seen = Date.now();
        await this.store.put(key, talk);
        if (await this.store.getAlarm() === null) await this.store.setAlarm(Date.now() + KEEP);
        const sent = await this.notify(talk, data.reach ? '☎ Coordonnées laissées par le visiteur : ' + question : question);
        if (!sent) return json({ error: 'not delivered' }, 502);
        await this.store.put('message:' + sent, { id: data.id, at: Date.now() });
        return json({ ok: true, after: talk.replies.length });
    }

    async replies(id, after) {
        const talk = await this.store.get('talk:' + id);
        return json({ replies: talk ? talk.replies.slice(after) : [] });
    }

    /* WhatsApp accepts free text during the 24 hours after the specialist's last message;
       outside that time only an approved template gets through. */
    notify(talk, question) {
        return this.store.get('specialist-wrote').then((last) => {
            const open = last && Date.now() - last < DAY - 60e3;
            if (open || !this.env.TEMPLATE) return this.send({ type: 'text', text: { body: `#${talk.code} (${talk.lang})\n${question}` } });
            const values = ['#' + talk.code, question.replace(/\s+/g, ' ')];
            return this.send({ type: 'template', template: { name: this.env.TEMPLATE, language: { code: this.env.TEMPLATE_LANGUAGE || 'fr' }, components: [{ type: 'body', parameters: values.map((text) => ({ type: 'text', text })) }] } });
        });
    }

    async send(message) {
        const { GRAPH = 'https://graph.facebook.com/v26.0', PHONE_NUMBER_ID, WHATSAPP_TOKEN, SPECIALIST } = this.env;
        try {
            const reply = await fetch(`${GRAPH}/${PHONE_NUMBER_ID}/messages`, { method: 'POST', headers: { Authorization: 'Bearer ' + WHATSAPP_TOKEN, 'Content-Type': 'application/json' },
                body: JSON.stringify({ messaging_product: 'whatsapp', recipient_type: 'individual', to: digits(SPECIALIST), ...message }) });
            if (!reply.ok) { console.error('WhatsApp refused the message', reply.status, await reply.text()); return null; }
            return (await reply.json()).messages?.[0]?.id || null;
        } catch (error) { console.error('WhatsApp unreachable', error.message); return null; }
    }

    async received(event) {
        const messages = (event.entry || []).flatMap((entry) => entry.changes || []).flatMap((change) => change.value?.messages || []);
        for (const message of messages) {
            if (message.from !== digits(this.env.SPECIALIST) || await this.store.get('done:' + message.id)) continue;
            await this.store.put({ ['done:' + message.id]: { at: Date.now() }, 'specialist-wrote': Date.now() });
            await this.answer(message);
        }
        return json({ ok: true });
    }

    /* the quoted message tells which visitor; else "#12 text"; else the only open conversation */
    async answer(message) {
        const note = (body) => this.send({ type: 'text', text: { body } });
        if (message.type !== 'text') { if (message.type !== 'reaction') await note('Le chat du site affiche seulement du texte. Écrivez votre réponse.'); return; }
        const talks = [...await this.store.list({ prefix: 'talk:' })], typed = /^\s*#(\d{1,3})\s+/.exec(message.text.body);
        const quoted = message.context?.id && await this.store.get('message:' + message.context.id);
        const active = talks.filter(([, talk]) => Date.now() - talk.seen < 30 * 60e3);
        const found = quoted ? talks.find(([key]) => key === 'talk:' + quoted.id)
            : typed ? talks.find(([, talk]) => talk.code === Number(typed[1])) : active.length === 1 ? active[0] : null;
        if (!found) {
            await note(active.length ? `Plusieurs visiteurs attendent : ${active.map(([, talk]) => '#' + talk.code).join(', ')}. Glissez sur le message du visiteur pour lui répondre, ou commencez par son numéro.` : 'Aucun visiteur n’attend de réponse en ce moment.');
            return;
        }
        const [key, talk] = found, text = (typed && !quoted ? message.text.body.slice(typed[0].length) : message.text.body).trim();
        if (!text) return;
        talk.replies.push(text.slice(0, 2000));
        await this.store.put(key, talk);
        if (Date.now() - talk.seen > 30 * 60e3) await note(`#${talk.code} a peut-être quitté le site : votre réponse s’affichera s’il revient dans la journée.`);
    }

    /* questions and answers are erased after a day */
    async alarm() {
        const limit = Date.now() - KEEP;
        for (const prefix of ['talk:', 'message:', 'done:']) {
            for (const [key, value] of await this.store.list({ prefix })) if ((value.seen || value.at) < limit) await this.store.delete(key);
        }
        if ((await this.store.list({ prefix: 'talk:', limit: 1 })).size) await this.store.setAlarm(Date.now() + 3600e3);
    }
}
