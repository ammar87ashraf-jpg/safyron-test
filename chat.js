/* The chat window of the expert: answers from a prepared list (site/chat.js), then the
   form or a meeting for anything more involved. Loaded when a visitor opens it.
   Nothing typed here leaves the page, except a confirmed meeting request and the
   questions passed on to a specialist (relay/worker.js), which the visitor is told about. */

const LOCALES = { fr: 'fr-FR', en: 'en-GB', ar: 'ar-u-nu-latn' };
/* one spelling for the letters that people write in several ways */
function plain(word) {
    return word.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[ًٌٍَُِّْـ]/g, '');
}
/* Arabic words lose their article, attached prepositions and common endings */
function arabicStem(word) {
    if (word.length > 4) word = word.replace(/^(?:وال|بال|فال|كال|لل|ال)/, '');
    return word.length > 4 ? word.replace(/(?:كم|ها|ات|ين|ون|ه)$/, '') : word;
}
const EMPTY = Object.fromEntries(Object.entries({
    fr: 'a ai au aux avec avez avoir c ce ces cet cette comment d dans de des du elle en est et etes etre faire fait faites faut il ils j je l la le les leur ma mais me mes moi mon n ne nos notre nous on ou par pas peut peux plus pour pouvez puis qu quand que quel quelle quelles quels qui quoi s sa sans se ses si son sont sur ta te tes tu un une vos votre vous y cest cet ca jai besoin veux voudrais dois doit aider svp stp trop bien',
    en: 'a about am an and any are as at be been by can could do does for from has have how i if in into is it its me my of on or our please should so some than that the their them then there they this mean meaning to us was we what when which will with would you your need want help please im i’m come too',
    ar: 'في من على الى عن ما ماذا ماهو ماهي هو هي هل كيف كم لي لنا لكم لديكم لدي عندي هذا هذه ذلك التي الذي ان او ثم بين اريد يمكن يمكنكم انا نحن انتم كل قد لا نعم اي و لماذا يجب'
}).map(([lang, list]) => [lang, new Set(list.split(' ').map(plain))]));
const words = (text, lang) => plain(text).toLowerCase().replace(/\boù|\sou\s*\??$/g, ' endroit').replace(/(\d)(mm|kw|bar|min)\b/g, '$1 $2').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/p&id/g, 'pid').split(/[^a-z0-9ء-ي]+/)
    .filter((word) => word && !EMPTY[lang].has(word)).map((word) => lang === 'ar' && /[ء-ي]/.test(word) ? arabicStem(word) : word.length > 3 ? word.replace(/(?:es|s|x|e)$/, '') : word);

/* one or two typing mistakes are accepted in long words */
function near(a, b) {
    if (a === b) return 1;
    if (a[0] !== b[0]) return 0;
    const short = Math.min(a.length, b.length);
    if (short >= 5 && (a.startsWith(b) || b.startsWith(a))) return 0.85;
    const allowed = short >= 9 ? 2 : short >= 5 ? 1 : 0;
    if (!allowed || Math.abs(a.length - b.length) > allowed) return 0;
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        const next = [i];
        for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        row = next;
    }
    return row[b.length] <= allowed ? 0.75 : 0;
}

/* The language of a question: its letters, then its small words. Unsure: no change. */
export function languageOf(question, current) {
    if (/[ء-ي]/.test(question)) return 'ar';
    const list = question.toLowerCase().split(/[^a-zà-ÿ]+/).filter(Boolean), count = (lang) => list.filter((word) => EMPTY[lang].has(word)).length;
    const fr = count('fr') + (/[àâçéèêëîïôùûœ]/i.test(question) ? 2 : 0), en = count('en');
    const guess = fr > en ? 'fr' : en > fr ? 'en' : null;
    if (!guess || guess === current) return current;
    return current === 'ar' || Math.abs(fr - en) > 1 ? guess : current;
}

export function createSearch(entries, lang) {
    const index = entries.map((entry) => {
        const weights = new Map(), add = (text, weight) => { for (const word of words(text, lang)) weights.set(word, Math.max(weights.get(word) || 0, weight)); };
        add(entry.answer, 0.3);
        add(entry.question, entry.words ? 0.8 : 1);
        add(entry.words, entry.kind === 'broad' ? 0.7 : 1);
        return weights;
    });
    const rare = new Map();
    for (const weights of index) for (const [word, weight] of weights) if (weight > 0.5) rare.set(word, (rare.get(word) || 0) + 1);
    const value = (word) => Math.log(1 + entries.length / (rare.get(word) || 1.5));
    /* best entries first; `score` is the share of the question that the entry covers */
    return (question, loose = false) => {
        const asked = [...new Set(words(question, lang))];
        const total = asked.reduce((sum, word) => sum + value(word), 0) || 1;
        return entries.map((entry, i) => {
            let sum = 0, strong = 0;
            for (const word of asked) {
                let best = 0;
                for (const [own, weight] of index[i]) best = Math.max(best, (entry.kind === 'exact' ? Number(word === own) : near(word, own)) * weight);
                sum += best * value(word);
                if (best > 0.5) strong += 1;
            }
            return { entry, strong, score: sum / total * (entry.kind === 'broad' ? 0.85 : 1) };
        }).filter((hit) => hit.strong && (loose || hit.score >= (hit.strong > 1 ? 0.34 : 0.5))).sort((a, b) => b.score - a.score);
    };
}

/* the moment at which the clocks of `zone` show this date and time */
function instant(year, month, day, hour, minute, zone) {
    const wanted = Date.UTC(year, month, day, hour, minute);
    let guess = wanted;
    for (let i = 0; i < 2; i++) {
        const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
            .formatToParts(guess).map(({ type, value }) => [type, Number(value)]));
        guess += wanted - Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
    }
    return new Date(guess);
}

const make = (tag, attributes = {}, ...children) => {
    const element = document.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) {
        if (name.startsWith('on')) element.addEventListener(name.slice(2), value);
        else if (value === true) element.setAttribute(name, '');
        else if (value !== false && value != null) element.setAttribute(name, value);
    }
    element.append(...children.filter((child) => child != null && child !== false));
    return element;
};

export async function startChat(panel, mascot) {
    const meeting = JSON.parse(panel.dataset.meeting);
    const log = panel.querySelector('[data-chat-log]'), form = panel.querySelector('[data-chat-form]'), input = form.elements.question;
    const pages = [...panel.querySelector('template').content.querySelectorAll('a')], tongues = [...panel.querySelectorAll('[data-chat-lang]')];
    const loaded = {}, asked = [];
    let lang, t, links, entries, search;
    /* The chat can speak another language than the page: the visitor picks it, or simply writes in it. */
    async function speak(next) {
        if (next === lang) return;
        loaded[next] ||= fetch(new URL(`assets/chat-${next}.json` + new URL(import.meta.url).search, import.meta.url)).then((response) => {
            if (!response.ok) throw new Error('Chat answers unavailable');
            return response.json();
        }).then((data) => ({ ...data, search: createSearch(data.entries, next) })).catch((error) => { delete loaded[next]; throw error; });
        const data = await loaded[next];
        ({ entries, search, text: t } = data);
        lang = next;
        links = Object.fromEntries(pages.filter((a) => a.lang === lang).map((a) => [a.dataset.page, a]));
        panel.lang = lang;
        panel.dir = lang === 'ar' ? 'rtl' : 'ltr';
        for (const element of panel.querySelectorAll('[data-t]')) element.textContent = t[element.dataset.t];
        if (panel.hasAttribute('data-guest')) heading();
        panel.setAttribute('aria-label', t.title);
        log.setAttribute('aria-label', t.log);
        input.placeholder = t.placeholder;
        panel.querySelector('[data-chat-close]').setAttribute('aria-label', t.close);
        form.querySelector('[type=submit]').setAttribute('aria-label', t.send);
        for (const button of tongues) button.setAttribute('aria-pressed', String(button.dataset.chatLang === lang));
    }
    await speak(document.documentElement.lang);
    for (const button of tongues) button.addEventListener('click', async () => {
        try { await speak(button.dataset.chatLang); } catch (error) { console.error(error); return; }
        log.replaceChildren();
        welcome();
    });
    let opener = null;

    function say(from, ...content) {
        const message = make('div', { class: 'chat-message from-' + from }, ...content);
        log.append(message);
        // a long answer is read from its first line
        log.scrollTo({ top: from.startsWith('expert') ? message.offsetTop - 14 : log.scrollHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        return message;
    }
    const text = (value) => make('p', {}, value);
    const choice = (label, action, main) => make('button', { type: 'button', class: 'chat-choice' + (main ? ' is-main' : ''), onclick: action }, label);
    const link = (page, label) => { const a = links[page]; return a && make('a', { class: 'text-link', href: a.getAttribute('href') }, label || a.textContent); };
    function openForm() {
        try { sessionStorage.setItem('enquiry', asked.join('\n')); } catch { /* private mode */ }
        location.href = links.contact.getAttribute('href');
    }
    const contact = () => make('div', { class: 'chat-choices' }, choice(t.meetLong, () => showMeeting(), true), choice(t.form, openForm));

    /* several questions in one message: one short answer for each */
    function answerAll(question) {
        const parts = (question.match(/[^?؟]+[?؟]/g) || []).map((part) => part.trim()).slice(0, 4);
        const found = parts.map((part) => search(part)[0]?.entry).filter((entry, i, all) => entry && entry.kind !== 'exact' && all.indexOf(entry) === i);
        if (parts.length < 2 || found.length < 2) return false;
        say('expert', ...found.flatMap((entry) => [make('p', {}, make('strong', {}, entry.question || links[entry.page]?.textContent || '')), text(entry.answer)]), found.length < parts.length && text(t.complex), contact());
        return true;
    }

    function answer(question) {
        const urgency = new RegExp(t.urgent, 'i').test(question) && entries.find((entry) => entry.kind === 'emergency');
        const hits = urgency ? [{ entry: urgency, score: 1 }] : search(question), best = hits[0], sure = Boolean(best);
        const long = question.length > 220 || (question.match(/\?/g) || []).length > 1;
        const urgent = sure && best.entry.kind === 'emergency';
        if (!urgent && answerAll(question)) { /* answered */ }
        else if (meeting.relay && !urgent && (!sure || best.entry.kind === 'human')) callSpecialist(question);
        else if (!sure) say('expert', text(long ? t.complex : t.unknown), contact());
        else {
            const { entry } = best;
            const near = hits.slice(1).filter((hit) => hit.entry.question && hit.score > best.score * 0.45).slice(0, 2).map((hit) => hit.entry);
            const page = !urgent && !['hello', 'thanks', 'about', 'contact'].includes(entry.page) && link(entry.page, t.more);
            say('expert', text(entry.answer), page && make('p', {}, page), long && !urgent && text(t.complex),
                !urgent && (long || ['complex', 'human'].includes(entry.kind)) && contact(),
                meeting.relay && !urgent && !long && !['exact', 'complex'].includes(entry.kind) && make('p', {}, make('button', { type: 'button', class: 'chat-escalate', onclick: (event) => { event.currentTarget.remove(); callSpecialist(question); } }, t.escalate)),
                !urgent && !long && near.length > 0 && make('div', { class: 'chat-related' }, make('p', {}, t.related), ...near.map((other) => choice(other.question, () => ask(other.question)))));
        }
        mascot.dispatchEvent(new CustomEvent('expert', { detail: 'answer' }));
    }
    /* A question without a sure answer goes to a specialist through the relay. When the
       specialist writes, the expert gives up his place to a second character who speaks for
       them, and the conversation stays there. After 30 seconds without a reply, the expert
       asks for a number or an e-mail, which goes to the specialist too. */
    const PATIENCE = 30e3, remember = () => { try { sessionStorage.setItem('specialist', JSON.stringify(talk)); } catch { /* private mode */ } };
    const typingDots = () => make('span', { class: 'chat-typing', 'aria-hidden': 'true' }, make('i'), make('i'), make('i'));
    const answered = () => Boolean(talk?.answered) && Date.now() - talk.last < 20 * 60e3;
    const testing = meeting.relay === 'test';
    let talk = null, timer, dots, guest = false, arriving = null, tries = 0;
    try { talk = JSON.parse(sessionStorage.getItem('specialist')); } catch { /* private mode */ }
    const send = async (data) => {
        const reply = await fetch(meeting.relay + '/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: talk.id, lang, ...data }) });
        if (!reply.ok) throw new Error('Relay answered ' + reply.status);
    };
    const speciality = () => t.specialists[talk?.page] || t.specialist;
    function heading() {
        panel.querySelector('[data-t=title]').textContent = guest ? speciality() : t.title;
        panel.toggleAttribute('data-guest', guest);
    }
    /* the second character walks in; the answer never waits more than five seconds for him */
    function welcomeGuest() {
        if (guest) return Promise.resolve();
        return arriving ||= new Promise((resolve) => {
            say('expert', text(t.handover));
            const here = () => { guest = true; arriving = null; heading(); resolve(); };
            mascot.addEventListener('specialist-here', here, { once: true });
            setTimeout(() => { if (arriving) { mascot.removeEventListener('specialist-here', here); here(); } }, 5000);
            mascot.dispatchEvent(new CustomEvent('expert', { detail: 'specialist' }));
        });
    }
    function dismissGuest() {
        if (!guest) return;
        guest = false;
        heading();
        mascot.dispatchEvent(new CustomEvent('expert', { detail: 'expert-back' }));
    }
    async function specialistSays(words) {
        dots?.remove(); dots = null;
        await welcomeGuest();
        say('expert from-specialist', make('p', { class: 'chat-who' }, speciality()), text(words));
        mascot.dispatchEvent(new CustomEvent('expert', { detail: 'answer' }));
    }
    async function callSpecialist(question) {
        const following = answered();
        talk ||= { id: crypto.randomUUID(), after: 0 };
        if (!following) {
            talk.page = search(question, true)[0]?.entry.page;
            dots = say('expert', text(t.calling), typingDots()).querySelector('.chat-typing');
        }
        if (testing) {
            tries += 1;
            talk.last = Date.now();
            if (tries % 2) setTimeout(() => specialistSays(t.demo), 3000);
            else { dismissGuest(); listen(); }
            return;
        }
        try { await send({ question }); } catch (error) {
            console.error(error);
            dots?.remove();
            say('expert', text(t.absent), contact());
            return;
        }
        if (following) say('note', text(t.forwarded));
        talk.last = Date.now();
        remember();
        listen(following);
    }
    function askForContact() {
        const field = make('input', { name: 'reach', type: 'text', required: true, maxlength: '120', autocomplete: 'email', placeholder: t.reach, 'aria-label': t.reach });
        const status = make('p', { role: 'status', class: 'chat-note' }, t.reachUse, ' ', link('privacy'));
        const leave = make('button', { type: 'submit', class: 'chat-choice is-main' }, t.leave);
        const box = make('form', { class: 'chat-reach', novalidate: true }, field, leave, status);
        box.addEventListener('submit', async (event) => {
            event.preventDefault();
            const value = field.value.trim(), digits = value.replace(/[^0-9٠-٩]/g, '').length;
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) && !(digits >= 8 && digits <= 15 && /^[+\d\s().\/٠-٩-]+$/.test(value))) { status.textContent = t.reachWrong; field.focus(); return; }
            leave.disabled = true;
            try { if (!testing) await send({ question: value, reach: true }); } catch (error) {
                console.error(error);
                status.textContent = t.failed;
                leave.disabled = false;
                return;
            }
            box.replaceWith(text(testing ? t.callingTest : t.reachDone));
            mascot.dispatchEvent(new CustomEvent('expert', { detail: 'done' }));
        });
        say('expert', text(t.waiting), box);
        mascot.dispatchEvent(new CustomEvent('expert', { detail: 'answer' }));
    }
    function listen(told = false) {
        clearTimeout(timer);
        const look = async () => {
            const quiet = Date.now() - talk.last;
            if (quiet > 30 * 60e3) { dismissGuest(); return; }
            if (!testing && !document.hidden) try {
                const reply = await fetch(`${meeting.relay}/replies?id=${talk.id}&after=${talk.after}`);
                const { replies } = reply.ok ? await reply.json() : { replies: [] };
                for (const words of replies) {
                    told = true;
                    Object.assign(talk, { after: talk.after + 1, last: Date.now(), answered: true });
                    remember();
                    await specialistSays(words);
                }
            } catch (error) { console.error('Relay unreachable', error); }
            if (!told && Date.now() - talk.last >= PATIENCE) { told = true; dots?.remove(); askForContact(); }
            if (testing && told) return;
            // often at first, then less and less
            timer = setTimeout(look, quiet < 3 * 60e3 ? 2500 : 10000);
        };
        timer = setTimeout(look, 1500);
    }

    function ask(question) {
        asked.push(question);
        say('visitor', text(question));
        if (answered() && !new RegExp(t.urgent, 'i').test(question)) { callSpecialist(question); return; }
        const typing = say('expert', typingDots());
        const ready = speak(languageOf(question, lang)).catch((error) => console.error('Language unavailable', error));
        setTimeout(async () => { await ready; typing.remove(); answer(question); }, 650);
    }
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const question = input.value.trim();
        if (!question) return;
        input.value = '';
        ask(question);
    });

    /* Meeting: the company's own booking page when there is one, else a request. */
    function showMeeting() {
        if (meeting.url) {
            say('expert', text(t.calendar), make('iframe', { class: 'chat-booking', src: meeting.url, title: t.meetLong }));
            return;
        }
        log.querySelector('.chat-meeting')?.closest('.chat-message').remove();
        const box = make('div', { class: 'chat-meeting' });
        const message = say('expert', text(t.minutes), box);
        const toTop = () => log.scrollTo({ top: message.offsetTop - 14 });
        const format = (options) => new Intl.DateTimeFormat(LOCALES[lang], options);
        const now = new Date(), first = new Date(now.getFullYear(), now.getMonth(), 1), earliest = now.getTime() + 24 * 3600e3, latest = now.getTime() + 60 * 24 * 3600e3;
        let shown = first;
        const slots = (date) => meeting.days.includes(date.getDay()) ? meeting.hours.flatMap(([from, to]) => {
            const list = [];
            for (let minute = from; minute + 30 <= to; minute += 30) {
                const at = instant(date.getFullYear(), date.getMonth(), date.getDate(), Math.floor(minute / 60), minute % 60, meeting.zone);
                if (at.getTime() > earliest && at.getTime() < latest) list.push(at);
            }
            return list;
        }) : [];
        const heading = (label, back) => make('div', { class: 'chat-step' }, back && make('button', { type: 'button', class: 'chat-back', onclick: back, 'aria-label': t.back }, '‹'), make('h3', { tabindex: '-1' }, label));
        const show = (...content) => { box.replaceChildren(...content); toTop(); };

        function month() {
            const move = (step) => { shown = new Date(shown.getFullYear(), shown.getMonth() + step, 1); month(); box.querySelector(step < 0 ? '[data-previous]:enabled, [data-next]' : '[data-next]:enabled, [data-previous]').focus(); };
            const blank = (shown.getDay() + 6) % 7, count = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate();
            const grid = make('div', { class: 'chat-days' });
            for (let i = 0; i < 7; i++) grid.append(make('span', { 'aria-hidden': 'true' }, format({ weekday: 'narrow' }).format(new Date(2024, 0, 1 + i))));
            for (let day = 1; day <= count; day++) {
                const date = new Date(shown.getFullYear(), shown.getMonth(), day), free = slots(date).length > 0;
                grid.append(make('button', { type: 'button', disabled: !free, style: day === 1 ? `grid-column:${blank + 1}` : null, 'aria-label': format({ weekday: 'long', day: 'numeric', month: 'long' }).format(date), onclick: () => times(date) }, String(day)));
            }
            show(heading(t.day), make('div', { class: 'chat-month' },
                make('button', { type: 'button', 'data-previous': true, disabled: shown <= first, 'aria-label': t.previous, onclick: () => move(-1) }, '‹'),
                make('strong', { 'aria-live': 'polite' }, format({ month: 'long', year: 'numeric' }).format(shown)),
                make('button', { type: 'button', 'data-next': true, disabled: new Date(shown.getFullYear(), shown.getMonth() + 1, 1).getTime() > latest, 'aria-label': t.next, onclick: () => move(1) }, '›')), grid);
        }
        function times(date) {
            show(heading(t.time, month), text(format({ weekday: 'long', day: 'numeric', month: 'long' }).format(date)),
                make('div', { class: 'chat-times' }, ...slots(date).map((at) => make('button', { type: 'button', onclick: () => details(date, at) }, format({ hour: '2-digit', minute: '2-digit' }).format(at)))),
                make('p', { class: 'chat-note' }, `${t.zone} (${Intl.DateTimeFormat().resolvedOptions().timeZone})`));
            box.querySelector('h3').focus({ preventScroll: true });
        }
        function details(date, at) {
            const when = format({ weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(at);
            const field = (id, label, type, complete) => make('label', {}, label, make('input', { name: id, id: 'chat-' + id, type, required: true, autocomplete: complete }));
            const topic = make('textarea', { name: 'message', id: 'chat-topic', rows: 2, required: true });
            topic.value = asked.join('\n');
            const status = make('p', { role: 'status', class: 'chat-note' }), submit = make('button', { type: 'submit', class: 'chat-choice is-main' }, t.confirm);
            const request = make('form', {}, field('name', t.name, 'text', 'name'), field('email', t.email, 'email', 'email'), make('label', {}, t.topic, topic),
                make('label', { class: 'chat-consent' }, make('input', { type: 'checkbox', name: 'consent', id: 'chat-consent', value: 'yes', required: true }), make('span', {}, t.consent, ' ', link('privacy'))), submit, status);
            request.addEventListener('submit', async (event) => {
                event.preventDefault();
                if (meeting.form) {
                    const body = new FormData(request);
                    body.set('meeting', when + ' (' + Intl.DateTimeFormat().resolvedOptions().timeZone + ')');
                    body.set('meeting_utc', at.toISOString());
                    body.set('need', 'meeting');
                    submit.disabled = true;
                    try {
                        const reply = await fetch(meeting.form, { method: 'POST', headers: { Accept: 'application/json' }, body });
                        if (!reply.ok) throw new Error('Form service rejected the request');
                    } catch { status.textContent = t.failed; submit.disabled = false; return; }
                }
                show(make('div', { class: 'chat-done', role: 'status' }, make('strong', {}, when), text(meeting.form ? t.sent : t.test)));
                mascot.dispatchEvent(new CustomEvent('expert', { detail: 'done' }));
            });
            show(heading(when, () => times(date)), request);
            request.elements.name.focus({ preventScroll: true });
        }
        month();
        mascot.dispatchEvent(new CustomEvent('expert', { detail: 'answer' }));
    }

    panel.querySelector('[data-chat-meeting]').addEventListener('click', showMeeting);
    panel.querySelector('[data-chat-enquiry]').addEventListener('click', openForm);
    panel.querySelector('[data-chat-close]').addEventListener('click', () => close());
    panel.addEventListener('keydown', (event) => { if (event.key === 'Escape') close(); });
    // stays above the on-screen keyboard
    const view = window.visualViewport;
    const fit = () => panel.style.setProperty('--keyboard', Math.max(0, innerHeight - view.height - view.offsetTop) + 'px');
    view?.addEventListener('resize', fit);
    view?.addEventListener('scroll', fit);

    function welcome() {
        const start = entries.filter((entry) => entry.question && entry.words && !['about', 'ot'].includes(entry.page));
        const picks = [0, 1].map((i) => start.splice(Math.floor(Math.random() * start.length * (i ? 1 : 0.3)), 1)[0]);
        say('expert', text(t.welcome), make('div', { class: 'chat-related' }, ...picks.map((entry) => choice(entry.question, () => ask(entry.question)))));
    }
    function open(mode, from) {
        opener = from;
        panel.hidden = false;
        mascot.dispatchEvent(new CustomEvent('expert', { detail: 'open' }));
        if (!log.childElementCount) {
            welcome();
            if (talk && meeting.relay && Date.now() - talk.last < 30 * 60e3) listen(true);
        }
        if (mode === 'meeting') showMeeting();
        else if (matchMedia('(hover: hover)').matches) input.focus();
        else panel.querySelector('[data-chat-close]').focus({ preventScroll: true });
    }
    function close() {
        panel.hidden = true;
        guest = false;
        arriving = null;
        heading();
        mascot.dispatchEvent(new CustomEvent('expert', { detail: 'close' }));
        // the bubble may be closed by now: he keeps the focus instead
        if (opener?.checkVisibility({ visibilityProperty: true })) opener.focus();
        else mascot.querySelector('[data-mascot-toggle]').focus();
    }
    return { open, close };
}
