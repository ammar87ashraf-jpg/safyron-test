const header = document.querySelector('.site-header');
const menuToggle = document.querySelector('.menu-toggle');
const mobileNav = matchMedia('(max-width: 1023px)');

document.documentElement.classList.add('js');
menuToggle.hidden = false;
menuToggle.addEventListener('click', () => toggleMenu(!header.hasAttribute('data-menu-open')));
mobileNav.addEventListener('change', () => toggleMenu(false));
document.addEventListener('click', (event) => {
    if (!header.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && header.hasAttribute('data-menu-open')) {
        toggleMenu(false);
        menuToggle.focus();
    }
});

function toggleMenu(open) {
    header.toggleAttribute('data-menu-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
}

/* Home page: one layer open at a time, one study open at a time in its layer, and the clip of a study
   plays while it is open. */
/* The space taken at the top of the window by the header and the ribbon of sections. */
const pinnedTop = () => (document.querySelector('.site-header')?.getBoundingClientRect().bottom || 0) + (document.querySelector('.ribbon')?.offsetHeight || 0) + 10;
/* Brings the title of an opened part just under the header, unless it already sits comfortably in the upper part of the window. */
function settle(door, always = false) {
    const top = door.getBoundingClientRect().top, limit = pinnedTop();
    if (always || top < limit || top > innerHeight * 0.4) scrollTo({ top: scrollY + top - limit, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
function oneAtATime(doors) {
    for (const door of doors) door.addEventListener('toggle', () => {
        if (!door.open) return;
        // closing the part that was open above shortens the page: the opened one keeps its place on the screen, then settles
        const before = door.getBoundingClientRect().top;
        for (const other of doors) if (other !== door) other.open = false;
        const moved = door.getBoundingClientRect().top - before;
        if (moved) scrollBy({ top: moved, behavior: 'instant' });
        settle(door);
    });
}
oneAtATime([...document.querySelectorAll('.layers .pv-study')]);
oneAtATime([...document.querySelectorAll('.pv-part')]);
oneAtATime([...document.querySelectorAll('.tip-cat')]);
for (const group of document.querySelectorAll('.pv-folds')) oneAtATime([...group.querySelectorAll('.pv-study')]);
for (const study of document.querySelectorAll('.pv-study')) {
    study.addEventListener('toggle', () => { const clip = study.querySelector('video'); if (!clip) return; if (study.open && !clip.src) { clip.poster = clip.dataset.poster; clip.src = clip.dataset.src; } if (study.open) clip.play().catch(() => {}); else clip.pause(); });
}

const bigScreen = () => matchMedia('(min-width: 900px)').matches && !navigator.connection?.saveData;

/* The film at the top of the home page starts by itself, silent, on its cover picture. One button gives
   it its voice from the beginning; the words being said are written under it. */
const cover = document.querySelector('[data-pv-film]');
if (cover) {
    const movie = cover.querySelector('video'), line = document.querySelector('[data-pv-line]');
    const sound = cover.querySelector('[data-pv-sound]'), pause = cover.querySelector('[data-pv-pause]');
    const parts = JSON.parse(cover.dataset.parts), welcome = cover.querySelector('[data-pv-welcome]');
    /* The words being said are written under the film and take colour as they are spoken. No voice gives its timing word
       by word, so each word is placed by its share of the letters of its part. In Arabic the voice is English: a whole
       sentence takes colour at a time. */
    const bySentence = document.documentElement.lang === 'ar';
    let shown = -1, pieces = [];
    const write = (part) => {
        const words = bySentence ? part.text.match(/[^.؟!]+[.؟!]*\s*/g) || [part.text] : part.text.split(/(?<=\s)/);
        const total = part.text.length;
        let before = 0;
        // the words are shown on the picture a few at a time, like subtitles: a new group starts after a punctuation mark or when the line is full
        const room = innerWidth < 700 ? 46 : 84;
        let group = 0, filled = 0;
        pieces = words.map((word) => {
            const span = document.createElement('span'); span.textContent = word;
            const from = before / total; before += word.length;
            if (filled && filled + word.length > room) { group++; filled = 0; }
            const piece = { span, from, group }; filled += word.length;
            if (/[.:;!?؟،,]\s*$/.test(word) && filled > room * 0.45) { group++; filled = 0; }
            return piece;
        });
        line.replaceChildren(...pieces.map(({ span }) => span));
    };
    const follow = () => {
        const now = parts.reduce((found, each, index) => each.at <= movie.currentTime + 0.05 ? index : found, 0);
        if (now !== shown) { shown = now; write(parts[now]); }
        const spoken = (movie.currentTime - parts[now].at - 0.25) / parts[now].say;
        let current = 0;
        for (const { span, from, group } of pieces) { const said = spoken > from; span.classList.toggle('said', said); if (said) current = group; }
        for (const { span, group } of pieces) span.hidden = group !== current;
        // the words of welcome stay on the first pictures, and come back when the film is over
        welcome.classList.toggle('gone', movie.currentTime > 3.2 && !movie.ended);
        // at the end the same sentence is written in the welcome words: the subtitle steps aside
        document.documentElement.classList.toggle('pv-ended', movie.ended);
    };
    // the line under the picture shows how far the film is, and moves it forward or back
    const seek = cover.querySelector('[data-pv-seek]');
    let dragging = false;
    const clock = cover.querySelector('[data-pv-time]'), minutes = (seconds) => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
    const place = () => { if (!dragging && movie.duration) seek.value = Math.round(movie.currentTime / movie.duration * 1000); seek.style.setProperty('--done', seek.value / 10 + '%'); if (movie.duration) clock.textContent = minutes(movie.currentTime) + ' / ' + minutes(movie.duration); };
    seek.addEventListener('input', () => { dragging = true; if (movie.duration) movie.currentTime = seek.value / 1000 * movie.duration; seek.style.setProperty('--done', seek.value / 10 + '%'); follow(); awake(); });
    for (const kind of ['change', 'pointerup', 'touchend']) seek.addEventListener(kind, () => { dragging = false; });
    movie.addEventListener('timeupdate', place);
    movie.addEventListener('timeupdate', follow);
    let frame = 0;
    const run = () => { follow(); place(); frame = movie.paused ? 0 : requestAnimationFrame(run); };
    movie.addEventListener('playing', () => { if (!frame) run(); });
    // the film starts silent; the small loudspeaker turns its voice on and off without starting it again
    sound.addEventListener('click', () => { movie.muted = !movie.muted; if (movie.paused) movie.play().catch(() => {}); });
    movie.addEventListener('volumechange', () => { sound.setAttribute('aria-pressed', String(!movie.muted)); cover.classList.toggle('pv-sounding', !movie.muted); });
    pause.addEventListener('click', () => { if (movie.paused) movie.play().catch(() => {}); else movie.pause(); });
    for (const kind of ['play', 'pause']) movie.addEventListener(kind, () => pause.setAttribute('aria-pressed', String(movie.paused)));
    // a click on the picture opens the film large in the middle of the window; the cross, the dark surround or Escape closes it
    const large = () => document.documentElement.classList.contains('pv-open');
    // in the large film the sound, the pause and the line hide while it plays; a touch on the picture shows them for a few seconds
    let hiding = 0;
    function awake() { cover.classList.remove('pv-quiet'); clearTimeout(hiding); if (large()) hiding = setTimeout(() => { if (large() && !movie.paused && !dragging) cover.classList.add('pv-quiet'); }, 3500); }
    const enlarge = (state) => { document.documentElement.classList.toggle('pv-open', state); awake(); };
    // on a computer the page opens on the film: the slogan stays just above it, one turn of the wheel away
    if (matchMedia('(min-width: 900px)').matches && !location.hash && scrollY < 4) {
        const bar = (name) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
        scrollTo({ top: cover.getBoundingClientRect().top + scrollY - bar('--header-height') - bar('--ribbon'), behavior: 'instant' });
    }
    // a click on the picture opens the film large and starts it again from the beginning, with its voice
    const fromStart = () => { enlarge(true); movie.currentTime = 0; movie.muted = false; movie.play().catch(() => {}); };
    // in the small window a click only makes the film large again, where it was; two quick clicks on the right half move ten seconds forward, on the left half ten seconds back
    const dock = cover.querySelector('.pv-dock'), small = () => document.documentElement.classList.contains('pv-mini');
    let opened = 0;
    movie.addEventListener('click', () => { if (large() || document.fullscreenElement) awake(); else { opened = Date.now(); if (small()) enlarge(true); else fromStart(); } });
    movie.addEventListener('dblclick', (event) => {
        if (!(large() || document.fullscreenElement) || Date.now() - opened < 700 || !movie.duration) return;
        const box = movie.getBoundingClientRect();
        movie.currentTime = Math.max(0, Math.min(movie.duration - 0.5, movie.currentTime + (event.clientX > box.left + box.width / 2 ? 10 : -10)));
        follow(); place(); awake();
    });
    cover.querySelector('[data-pv-again]').addEventListener('click', () => { movie.currentTime = 0; movie.play().catch(() => {}); follow(); place(); });
    cover.querySelector('[data-pv-large]').addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else enlarge(!large()); });
    cover.querySelector('[data-pv-full]').addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (dock.requestFullscreen) dock.requestFullscreen().catch(() => {});
        else movie.webkitEnterFullscreen?.();
    });
    document.querySelector('[data-pv-hint]')?.addEventListener('click', fromStart);
    // once the visitor has scrolled past the film it goes on in a small window in the corner, which can be closed and opened again
    const root = document.documentElement;
    new IntersectionObserver(([entry]) => { root.classList.toggle('pv-mini', !entry.isIntersecting && entry.boundingClientRect.top < 0); }, { threshold: 0.15 }).observe(cover);
    cover.querySelector('[data-pv-reopen]').addEventListener('click', () => { root.classList.remove('pv-mini-off'); if (movie.paused) movie.play().catch(() => {}); });
    for (const control of cover.querySelectorAll('.pv-controls button')) control.addEventListener('click', awake);
    for (const kind of ['play', 'pause']) movie.addEventListener(kind, awake);
    cover.querySelector('[data-pv-close]').addEventListener('click', () => { if (large()) enlarge(false); else { root.classList.add('pv-mini-off'); movie.pause(); } });
    cover.querySelector('[data-pv-shade]').addEventListener('click', () => enlarge(false));
    addEventListener('keydown', (event) => { if (event.key === 'Escape') enlarge(false); });
    // The film starts by itself. A phone that saves power or data can refuse that: the first touch starts it then.
    let asked = false;
    pause.addEventListener('click', () => { asked = true; }, true);
    const start = () => { if (!asked && movie.paused && !movie.currentTime) movie.play().catch(() => {}); };
    start();
    for (const kind of ['pointerup', 'touchend', 'keydown']) addEventListener(kind, start, { once: true, passive: true });

}

const studies = document.querySelector('#deluge') || document.querySelector('.homepage .layers');
followMascot(document.querySelector('[data-mascot]'), studies);

/* The expert lives along the bottom of the window. For each study he looks at the
   scene or walks to another place, then gives a tip in his bubble. Between tips he
   keeps himself busy (see mascot3d.js), explains a detector, or strolls
   out on the right and comes back from the left, thinking. When the visitor fills in a form he takes notes.
   Closing the bubble or the chat sends him to his corner, or to the place where the visitor has put him. He stands still there until he is selected. */
function followMascot(root, section) {
    if (!root) return;
    const walker = root.querySelector('.mascot-walker');
    const text = root.querySelector('[data-mascot-text]');
    const toggle = root.querySelector('[data-mascot-toggle]');
    const steps = section ? [...section.querySelectorAll('[data-study]')] : [];
    const lessons = JSON.parse(text.dataset.lessons);
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    // closed in one language, he greets again when the visitor chooses another one
    const shut = 'closed ' + document.documentElement.lang;
    const store = { get: () => { try { return sessionStorage.getItem('mascot'); } catch { return null; } },
        set: (value) => { try { sessionStorage.setItem('mascot', value); } catch { /* private mode */ } } };
    // the greeting, or the tip of the study, comes first; the others follow in turn
    const advice = [[text.dataset.greeting, ...JSON.parse(text.dataset.tips)], ...steps.map((step) => JSON.parse(step.dataset.tips))], told = advice.map(() => 0);
    const another = () => { current = advice[subject][told[subject]++ % advice[subject].length]; };
    let guest = false, subject = -1, current = null, x = 0, timer = 0, hide = 0, idle = 0, notes = 0, reading = false, turn = 0, lesson = 0, away = false;

    const closed = () => root.hasAttribute('data-closed'), chatting = () => root.hasAttribute('data-chatting');
    const width = () => document.documentElement.clientWidth;
    const span = () => Math.max(0, width() - walker.offsetWidth - 12);
    // his corner: under the scene, on the right, or on the left when the page reads from right to left
    // or the place where the visitor has put him, except beside the chat
    let put = null;
    try { const kept = parseFloat(sessionStorage.getItem('mascot-place')); if (kept >= 0) put = kept * span(); } catch { /* private mode */ }
    const keep = () => { try { sessionStorage.setItem('mascot-place', String(put / (span() || 1))); } catch { /* private mode */ } };
    const corner = () => document.dir === 'rtl' ? 12 : span(), home = () => put === null || chatting() ? corner() : Math.min(put, span()), aside = () => Math.round(span() * (document.dir === 'rtl' ? 0.4 : 0.6));
    // the door on the side of his corner, so that he is there and speaks after a few steps
    const door = () => document.dir === 'rtl' ? -walker.offsetWidth - 10 : width() + 10;
    const after = (seconds, then) => { clearTimeout(timer); timer = setTimeout(then, seconds * 1000); };
    const act = (name) => { if (name) root.dataset.act = name; else delete root.dataset.act; };
    function place(target, seconds = 0, pace = 'linear') {
        x = target;
        walker.style.transition = seconds ? `transform ${seconds}s ${pace}` : 'none';
        walker.style.transform = `translateX(${x}px)`;
        settleBubble();
    }
    /* The bubble opens on the side where there is more room, or over his head. */
    function settleBubble() {
        const bubble = text.parentElement.offsetWidth, room = Math.max(x, width() - x - walker.offsetWidth) - 14;
        root.toggleAttribute('data-bubble-over', bubble > room);
        root.style.setProperty('--bubble-left', Math.max(8 - x, Math.min(width() - 8 - bubble - x, (walker.offsetWidth - bubble) / 2)) + 'px');
        root.toggleAttribute('data-bubble-right', x + walker.offsetWidth / 2 < width() / 2);
    }
    /* A stroll is slower, and its name says how he walks: thinking, calm or about to greet. */
    function walkTo(target, then, stroll = '') {
        const distance = Math.abs(target - x);
        act();
        if (calm.matches || distance < 6) { place(target); root.removeAttribute('data-walking'); then(); return; }
        root.dataset.facing = target < x ? 'left' : 'right';
        root.setAttribute('data-walking', stroll);
        const small = innerWidth < 700;
        const seconds = distance / (stroll ? Math.max(small ? 30 : 42, distance / 11) : Math.min(125, Math.max(60, distance / 5)));
        // a short time to turn before the first step
        after(0.18, () => {
            place(target, seconds, 'cubic-bezier(.3, .15, .7, .9)');
            after(seconds, () => { root.removeAttribute('data-walking'); delete root.dataset.facing; after(0.45, then); });
        });
    }
    /* Comes in slowly from the side, never twice in a row the same way: thinking with a hand on his chin,
       hands behind his back, or with a wave. */
    const ways = { thinking: [['think', 1.3], ['smile', 1.5]], calm: [['smile', 1.6]], hello: [['wave', 1.7], ['smile', 0.9]] };
    let lastWay = '';
    function enter(target, then) {
        if (calm.matches) { place(target); then(); return; }
        away = true;
        if (x < width() && x > -walker.offsetWidth) place(door());
        const open = Object.keys(ways).filter((name) => name !== lastWay), way = lastWay = open[Math.floor(Math.random() * open.length)];
        const play = ([step, ...rest]) => { if (!step) { act(); away = false; then(); return; } act(step[0]); after(step[1], () => play(rest)); };
        walkTo(target, () => play(ways[way]), way);
    }
    function leaveAndReturn(target, then) {
        root.setAttribute('data-quiet', '');
        away = true;
        walkTo(width() + 10, () => after(1.2, () => { place(-walker.offsetWidth - 10); enter(target, then); }));
    }
    function speak(message, seconds = 2.6) {
        if (chatting()) return;
        text.textContent = message;
        root.removeAttribute('data-quiet');
        root.setAttribute('data-talking', '');
        clearTimeout(hide);
        // on a small screen the bubble steps aside once it has been read
        const small = innerWidth < 700;
        // a long message stays longer: the time to read it, about fourteen characters a second, and never less than seven seconds
        const reading = Math.min(30, Math.max(7, 3 + message.length / 14));
        hide = setTimeout(() => { root.removeAttribute('data-talking'); if (small) root.setAttribute('data-quiet', ''); }, (small ? reading : Math.max(seconds, message.length / 20)) * 1000);
        rest();
    }
    /* What he does when the page has not changed for a while. */
    function rest() {
        clearTimeout(idle);
        if (calm.matches) return;
        idle = setTimeout(() => {
            if (closed() || chatting() || away || notes || document.hidden || root.hasAttribute('data-walking')) { rest(); return; }
            const wide = innerWidth >= 1024, chance = Math.random();
            another();
            if (innerWidth >= 700 && chance < 0.5) {
                // takes a detector out of his pocket and explains how it works
                const [name, message] = lessons[lesson++ % lessons.length];
                act(name);
                after(1.1, () => { text.textContent = message; root.removeAttribute('data-quiet'); after(9.5, () => { act(); text.textContent = current; rest(); }); });
            } else if (chance < (wide ? 0.75 : 0.65)) leaveAndReturn(wide ? Math.random() < 0.5 ? home() : aside() : home(), () => speak(current));
            else if (wide) { root.setAttribute('data-quiet', ''); walkTo(Math.abs(x - home()) < span() * 0.2 ? aside() : home(), () => speak(current)); }
            else { root.setAttribute('data-quiet', ''); act('screen'); after(1.7, () => { act(); after(0.6, () => speak(current)); }); }
        }, 15000 + Math.random() * 12000);
    }
    function update() {
        const now = reading ? 1 + +section.dataset.step : 0;
        if (now === subject) return;
        const first = subject < 0;
        subject = now;
        another();
        if (closed()) { text.textContent = current; root.toggleAttribute('data-new', !first); return; }
        if (chatting()) return;
        if (away && !first) return;                         // he says it when he is back
        clearTimeout(idle);
        root.setAttribute('data-quiet', '');
        root.removeAttribute('data-talking');
        if (first) { enter(home(), () => speak(current)); return; }
        turn += 1;
        if (turn % 4 === 3 && innerWidth >= 1024) walkTo(Math.abs(x - home()) < span() * 0.2 ? aside() : home(), () => speak(current));
        else if (turn % 7 === 5) leaveAndReturn(home(), () => speak(current));
        else {
            // finishes a walk that was interrupted, then looks at the scene before speaking
            const settle = () => { act('screen'); after(calm.matches ? 0 : 1.7, () => { act(); after(calm.matches ? 0 : 0.6, () => speak(current)); }); };
            if (root.hasAttribute('data-walking')) walkTo(home(), settle); else settle();
        }
    }
    function open(state) {
        root.toggleAttribute('data-closed', !state);
        toggle.setAttribute('aria-expanded', String(state));
        store.set(state ? 'open' : shut);
        root.removeAttribute('data-new');
        act();
        if (state) speak(current);
        else { clearTimeout(hide); clearTimeout(idle); root.removeAttribute('data-talking'); walkTo(home(), () => {}); }
    }

    root.hidden = false;
    if (store.get() === shut) { root.setAttribute('data-closed', ''); toggle.setAttribute('aria-expanded', 'false'); place(home()); }
    else place(calm.matches ? home() : door());
    toggle.addEventListener('click', () => {
        if (chatting() || carried) { carried = false; return; }
        if (closed()) open(true);
        else if (root.hasAttribute('data-quiet')) { another(); speak(current); }
        else open(false);
    });
    /* The visitor can hold him, move him, and throw him: he falls, bounces on the edges and
       stays where he lands. With the keyboard, the left and right arrows move him. */
    let carried = false, grip = null, flight = 0;
    const lift = (y, lean = 0) => {
        walker.style.transition = 'none';
        walker.style.transform = `translate(${x}px, ${y}px)`;
        toggle.style.transform = lean ? `rotate(${Math.max(-28, Math.min(28, lean))}deg)` : '';
    };
    function takeUp() {
        const box = walker.getBoundingClientRect(), ground = root.getBoundingClientRect().top - box.height - parseFloat(getComputedStyle(walker).bottom);
        cancelAnimationFrame(flight); clearTimeout(timer); clearTimeout(idle); clearTimeout(hide); clearTimeout(notes); notes = 0;
        x = box.left; grip.x = x; grip.y = box.top - ground; grip.top = -ground;
        away = carried = true; root.removeAttribute('data-scared');
        act(); root.removeAttribute('data-walking'); delete root.dataset.facing;
        root.removeAttribute('data-talking'); root.setAttribute('data-quiet', ''); root.setAttribute('data-held', '');
        lift(grip.y);
    }
    function land() {
        root.removeAttribute('data-held');
        put = x = Math.max(0, Math.min(span(), x));
        place(x); toggle.style.transform = ''; carried = false; keep();
        const resume = () => { act(); away = false; if (closed()) return; if (chatting()) walkTo(home(), () => {}); else speak(current); };
        // after a fright he blows, then goes on with what he was doing
        if (root.hasAttribute('data-scared')) { root.removeAttribute('data-scared'); act('puff'); after(2, resume); }
        else { act('smile'); after(1.2, resume); }
    }
    // knocked against an edge of the window, or dropped from high: he is frightened until he is back on his feet
    const scare = () => root.setAttribute('data-scared', '');
    function fall(y, vx, vy, top) {
        if (calm.matches) { land(); return; }
        if (y < -innerHeight * 0.3 || Math.hypot(vx, vy) > 900) scare();
        let last = performance.now();
        const step = (now) => {
            const dt = Math.min(0.032, (now - last) / 1000), edge = width() - walker.offsetWidth;
            last = now;
            vy += 2600 * dt; vx -= vx * 1.1 * dt; x += vx * dt; y += vy * dt;
            if (x < 0 || x > edge) { x = Math.max(0, Math.min(edge, x)); vx *= -0.55; scare(); }
            if (y < top) { y = top; vy = Math.abs(vy) * 0.3; scare(); }
            if (y >= 0) { y = 0; vx *= 0.6; vy = vy > 260 ? vy * -0.38 : 0; }
            if (y === 0 && !vy && Math.abs(vx) < 60) { land(); return; }
            lift(y, y < 0 ? vx / 45 : 0);
            flight = requestAnimationFrame(step);
        };
        flight = requestAnimationFrame(step);
    }
    toggle.addEventListener('pointerdown', (event) => {
        carried = false;
        if (chatting() || event.button || grip) return;
        grip = { id: event.pointerId, fromX: event.clientX, fromY: event.clientY, trail: [], taken: false };
        toggle.setPointerCapture(event.pointerId);
        grip.wait = setTimeout(() => { grip.taken = true; takeUp(); }, 260);
    });
    toggle.addEventListener('pointermove', (event) => {
        if (event.pointerId !== grip?.id) return;
        const dx = event.clientX - grip.fromX, dy = event.clientY - grip.fromY;
        if (!grip.taken) { if (Math.hypot(dx, dy) < 7) return; clearTimeout(grip.wait); grip.taken = true; takeUp(); }
        const now = performance.now(), trail = grip.trail;
        trail.push([now, event.clientX, event.clientY]);
        while (trail.length > 2 && now - trail[0][0] > 90) trail.shift();
        const free = grip.x + dx, high = grip.y + dy;
        x = Math.max(0, Math.min(width() - walker.offsetWidth, free));
        grip.now = Math.max(grip.top, Math.min(0, high));
        // pushed against a side or the top of the window while he is carried
        if (free < -4 || free > width() - walker.offsetWidth + 4 || high < grip.top - 4) scare();
        lift(grip.now, (event.clientX - trail[0][1]) / 3);
    });
    const letGo = ({ pointerId }) => {
        if (pointerId !== grip?.id) return;
        const { taken, trail, now = grip.y, top, wait } = grip;
        clearTimeout(wait); grip = null;
        if (!taken) return;
        const [a, b] = [trail[0], trail.at(-1)], time = b && performance.now() - b[0] < 80 ? (b[0] - a[0]) / 1000 : 0, cap = (v) => Math.max(-1700, Math.min(1700, v));
        fall(now, time ? cap((b[1] - a[1]) / time) : 0, time ? cap((b[2] - a[2]) / time) : 0, top);
    };
    toggle.addEventListener('pointerup', letGo);
    toggle.addEventListener('pointercancel', letGo);
    toggle.addEventListener('contextmenu', (event) => event.preventDefault());
    toggle.addEventListener('keydown', ({ key }) => {
        const way = { ArrowLeft: -1, ArrowRight: 1 }[key];
        if (!way || away || chatting()) return;
        put = Math.max(0, Math.min(span(), x + way * 60)); keep();
        root.setAttribute('data-quiet', '');
        walkTo(put, () => { if (!closed()) speak(current); });
    });
    /* The chat opens beside him. He stays in the corner, takes notes and answers. */
    const panel = root.querySelector('[data-chat]');
    let chat;
    // the buttons of the expert, and the calendar of the header
    for (const button of document.querySelectorAll('[data-chat-open]')) {
        button.addEventListener('click', async () => {
            try {
                chat ||= import('./chat.js?v=52f5b7e9f1').then(({ startChat }) => startChat(panel, root));
                (await chat).open(button.dataset.chatOpen, button);
            } catch (error) {
                console.error('Unable to open the chat', error);
                location.href = panel.querySelector('template').content.querySelector(`[data-page="contact"][lang="${document.documentElement.lang}"]`).getAttribute('href');
            }
        });
    }
    /* The expert leaves and the specialist takes his place, or the other way round. */
    const still = toggle.querySelector('img'), portraits = { expert: still.src, specialist: still.src.replace('mascot.webp', 'specialist.webp') };
    function cast(name) {
        guest = name === 'specialist';
        root.toggleAttribute('data-guest', guest);
        still.src = portraits[name];
        root.dispatchEvent(new CustomEvent('cast', { detail: name }));
    }
    function relay(name, then) {
        clearTimeout(notes); notes = 0;
        root.setAttribute('data-passing', '');               // on a phone they are seen above the chat
        root.removeAttribute('data-talking');
        walkTo(door(), () => {
            cast(name);
            walkTo(home(), () => { act('smile'); then?.(); after(1.6, () => { act(); if (!guest) root.removeAttribute('data-passing'); }); });
        });
    }
    root.addEventListener('expert', ({ detail }) => {
        clearTimeout(hide); clearTimeout(idle);
        if (detail === 'specialist') { if (!guest) relay('specialist', () => root.dispatchEvent(new CustomEvent('specialist-here'))); return; }
        if (detail === 'expert-back') { if (guest) relay('expert'); return; }
        if (detail === 'open') {
            clearTimeout(timer);
            away = false;
            place(Math.min(width(), walker.getBoundingClientRect().left));
            root.setAttribute('data-chatting', '');
            root.setAttribute('data-quiet', '');
            root.removeAttribute('data-talking');
            walkTo(home(), () => {});
        } else if (detail === 'close') {
            // the visitor has finished with him: he stops and waits to be called
            clearTimeout(notes); notes = 0;
            root.removeAttribute('data-chatting');
            root.removeAttribute('data-passing');
            if (guest) cast('expert');
            open(false);
        } else {
            clearTimeout(notes); notes = 0;
            act(detail === 'done' ? 'smile' : undefined);
            root.toggleAttribute('data-talking', detail === 'answer');
            hide = setTimeout(() => { act(); root.removeAttribute('data-talking'); }, 3200);
        }
    });
    // his bubble can step aside as soon as a small screen is scrolled; it is left on, so that he comments what is being read
    const HIDE_ON_SCROLL = false;
    let read = scrollY;
    addEventListener('scroll', () => {
        if (!HIDE_ON_SCROLL || innerWidth >= 700 || root.hasAttribute('data-quiet')) { read = scrollY; return; }
        if (Math.abs(scrollY - read) < 60) return;
        root.setAttribute('data-quiet', '');
        root.removeAttribute('data-talking');
    }, { passive: true });
    root.querySelector('[data-mascot-close]').addEventListener('click', () => { open(false); toggle.focus(); });
    addEventListener('resize', () => {
        if (away) return;
        if (root.hasAttribute('data-walking')) { clearTimeout(timer); root.removeAttribute('data-walking'); delete root.dataset.facing; after(0.3, () => speak(current)); }
        place(closed() ? home() : Math.min(x, span()));
    });
    // he writes down what the visitor writes
    document.addEventListener('input', ({ target }) => {
        if (closed() || !target.matches('input:not([type=checkbox]):not([type=radio]):not([type=file]), textarea')) return;
        if (root.hasAttribute('data-held')) return;
        if (away && (x >= width() || x <= -walker.offsetWidth)) return;                   // still off the screen
        if (!notes) { if (away) { away = false; place(walker.getBoundingClientRect().left); } clearTimeout(timer); root.removeAttribute('data-walking'); root.removeAttribute('data-talking'); if (innerWidth < 1024) root.setAttribute('data-quiet', ''); act('write'); }
        clearTimeout(notes);
        notes = setTimeout(() => { notes = 0; act(); rest(); }, 3200);
    });
    if (section) {
        section.addEventListener('scenestep', update);
        const list = section.querySelector('.study-list');
        if (list) new IntersectionObserver(([entry]) => { reading = entry.isIntersecting; update(); }, { rootMargin: '-45% 0px -45% 0px' }).observe(list);
        else {
            // subjects under buttons: he speaks about the one that crosses the middle of the window, or that has just been opened
            const about = (step) => { section.dataset.step = steps.indexOf(step); reading = true; update(); };
            const seen = new IntersectionObserver((entries) => { for (const entry of entries) if (entry.isIntersecting) about(entry.target); }, { rootMargin: '-42% 0px -42% 0px' });
            for (const step of steps) { seen.observe(step); step.addEventListener('toggle', () => { if (step.open) about(step); }); }
            new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) { reading = false; update(); } }).observe(section);
        }
    }
    // he is modelled in 3D; the still picture stays for data saving or without WebGL
    // on the home page his model waits until the film has started, so that it does not slow the film down
    const film = document.querySelector('.pv-film');
    const ready = !film || !film.paused && film.currentTime > 0 ? Promise.resolve() : new Promise((resolve) => { film.addEventListener('playing', resolve, { once: true }); setTimeout(resolve, 8000); });
    const begin = navigator.connection?.saveData ? Promise.resolve()
        : ready.then(() => import('./mascot3d.js?v=52f5b7e9f1')).then(({ startMascot }) => startMascot(root, toggle, { still: calm.matches })).catch(() => {});
    // he comes in once he is drawn, or after three seconds at the latest
    // on the page of the film he comes in at once, invites the visitor to watch it and goes out again; he is back as soon as the page is scrolled down
    if (!film) { Promise.race([begin, new Promise((resolve) => setTimeout(resolve, 3000))]).then(update); return; }
    let out = 0, gone = false, from = null;
    setTimeout(() => { from = scrollY; }, 700);                 // after the page has put the film in place
    const leave = () => {
        if (closed() || chatting() || carried || away) return;
        clearTimeout(hide); clearTimeout(idle);
        root.setAttribute('data-quiet', ''); root.removeAttribute('data-talking');
        away = gone = true;
        walkTo(door(), () => { if (gone) root.setAttribute('data-wait', ''); });
    };
    const back = () => {
        if (from === null || scrollY < from + 60) return;
        removeEventListener('scroll', back);
        clearTimeout(out);
        if (!gone) return;
        gone = false; root.removeAttribute('data-wait');
        place(door()); enter(home(), () => speak(current));
    };
    addEventListener('scroll', back, { passive: true });
    Promise.race([begin, new Promise((resolve) => setTimeout(resolve, 1200))]).then(() => { update(); out = setTimeout(leave, calm.matches ? 10000 : 15000); });
}

if (studies?.id === 'deluge') followStudies(studies);

/* A bar whose links run on their own, round and round. It stops as soon as the visitor
   points at it, touches it or moves it, and starts again a few seconds later. */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function runAround(bar, strip, speed) {                                 // pixels a second
    const links = [...strip.querySelectorAll('a')], rtl = document.dir === 'rtl' ? -1 : 1;
    // a second copy follows the first, so that the loop has no visible end
    const copies = links.map((link) => { const copy = link.cloneNode(true); copy.tabIndex = -1; copy.setAttribute('aria-hidden', 'true'); return copy; });
    let held = false, stopped = false, wait = 0, at = 0, last = 0, frame = 0;

    const lap = () => Math.abs(copies[0].offsetLeft - links[0].offsetLeft);
    const pause = (seconds) => { wait = Math.max(wait, performance.now() + seconds * 1000); };
    function run(now) {
        frame = requestAnimationFrame(run);
        const dt = Math.min(0.3, (now - last) / 1000);              // keeps its speed on a slow device
        last = now;
        if (held || now < wait) { at = Math.abs(strip.scrollLeft); return; }
        at += speed * dt;
        if (at >= lap()) at -= lap();
        strip.scrollLeft = at * rtl;
    }
    function turn() {
        cancelAnimationFrame(frame);
        const moving = !calm.matches && !document.hidden && !stopped;
        if (moving && !copies[0].isConnected) strip.append(...copies);
        if (calm.matches) copies.forEach((copy) => copy.remove());
        if (moving) { last = performance.now(); at = Math.abs(strip.scrollLeft); frame = requestAnimationFrame(run); }
    }
    bar.addEventListener('pointerenter', ({ pointerType }) => { if (pointerType === 'mouse') held = true; });
    bar.addEventListener('pointerleave', ({ pointerType }) => { if (pointerType === 'mouse') { held = false; pause(1); } });
    bar.addEventListener('focusin', () => { if (bar.matches(':has(:focus-visible)')) held = true; });
    bar.addEventListener('focusout', () => { held = false; pause(1); });
    for (const type of ['touchstart', 'touchmove', 'touchend', 'wheel']) bar.addEventListener(type, () => pause(3.5), { passive: true });
    document.addEventListener('visibilitychange', turn);
    calm.addEventListener('change', turn);
    turn();
    return { links, copies, pause, stop(state) { stopped = state; turn(); } };
}

/* News at the foot of the page, with a button to stop them. */
const newsBar = document.querySelector('[data-news]');
if (newsBar) {
    const button = newsBar.querySelector('[data-news-pause]'), labels = [button.getAttribute('aria-label'), button.dataset.play];
    const { stop } = runAround(newsBar, newsBar.querySelector('div'), 58);
    let stopped = false;
    const show = () => { button.hidden = calm.matches; };
    button.addEventListener('click', () => { stopped = !stopped; stop(stopped); newsBar.toggleAttribute('data-stopped', stopped); button.setAttribute('aria-label', labels[+stopped]); });
    calm.addEventListener('change', show);
    show();
}

/* A link can point inside closed folds: a click on it opens them, then goes there. */
const reveal = (stop) => {
    if (!stop?.closest('details')) return;
    for (let door = stop.closest('details'); door; door = door.parentElement.closest('details')) door.open = true;
    setTimeout(() => settle(stop.closest('details') === stop || stop.matches('summary') ? stop.closest('details') : stop, true), 120);
};
document.addEventListener('click', (event) => { const link = event.target.closest?.('a[href^="#"]'); if (link && link.hash.length > 1) reveal(document.getElementById(decodeURIComponent(link.hash.slice(1)))); });
if (location.hash.length > 1) reveal(document.getElementById(decodeURIComponent(location.hash.slice(1))));

/* Ribbon of the home page: the section being read is marked, and shown for a moment when it changes. */
const ribbon = document.querySelector('[data-ribbon]');
if (ribbon) {
    const strip = ribbon.firstElementChild, { links, copies, pause } = runAround(ribbon, strip, 38);
    const stops = links.map((link) => document.querySelector(link.hash));
    let queued = 0, current = -1;

    const mark = () => {
        queued = 0;
        const line = innerHeight * .55;
        let index = -1;
        stops.forEach((stop, i) => { if ((stop.checkVisibility?.() ?? stop.getClientRects().length > 0) && stop.getBoundingClientRect().top < line) index = i; });
        if (index === current) return;
        for (const list of [links, copies]) { list[current]?.removeAttribute('aria-current'); list[index]?.setAttribute('aria-current', 'location'); }
        current = index;
        if (index < 0) return;
        const link = links[index];
        pause(2.5);
        strip.scrollTo({ left: link.offsetLeft - (strip.clientWidth - link.offsetWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' });
    };
    const queue = () => { queued ||= requestAnimationFrame(mark); };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    mark();
}

/* The page scrolls normally. The study being read is the active step, and the
   scene plays the matching extract: the 3D model on wide screens, a short clip
   on phones, or a still image when motion or data must be spared. */
function followStudies(root) {
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    const wide = matchMedia('(min-width: 1024px) and (min-height: 560px)');
    const connection = navigator.connection;
    const steps = [...root.querySelectorAll('[data-study]')];
    const captions = steps.map((step) => JSON.parse(step.dataset.captions));
    const caption = root.querySelector('[data-scene-caption]');
    const stills = [...root.querySelectorAll('.scene-stills img')];
    const video = root.querySelector('video');
    const clip = () => video.dataset.clips + steps[active].dataset.still + '.mp4';
    const pause = root.querySelector('[data-scene-pause]');
    let active = 0, queued = 0, settle = 0;
    let near = false, visible = false, loading = false, unavailable = false;
    let startScene;

    const animated = () => motion.matches && !connection?.saveData;
    const paused = () => root.hasAttribute('data-paused');

    function activate(index) {
        active = index;
        root.dataset.step = index;
        steps.forEach((step, i) => step.toggleAttribute('data-active', i === index));
        caption.textContent = captions[index][0];
        for (const image of stills) image.src = image.src.replace(/[^/]+(-(?:dark|light)\.webp)$/, steps[index].dataset.still + '$1');
        root.dispatchEvent(new Event('scenestep'));
        if (video.hasAttribute('src')) sync();
    }
    function readPosition() {
        queued = 0;
        const line = innerHeight * .55;
        let index = 0;
        steps.forEach((step, i) => { if (step.getBoundingClientRect().top < line) index = i; });
        clearTimeout(settle);
        // a quick scroll passes over the steps without starting each of them
        if (index !== active) settle = setTimeout(activate, 200, index);
    }
    const queue = () => { queued ||= requestAnimationFrame(readPosition); };

    function sync() {
        root.toggleAttribute('data-offscreen', !visible);
        root.dispatchEvent(new Event('scenevisibility'));
        const film = (!wide.matches || unavailable) && animated() && (near || video.hasAttribute('src'));
        if (!film) root.removeAttribute('data-film');
        else if (video.getAttribute('src') !== clip()) {
            // the still of the study stays until the clip can play
            root.removeAttribute('data-film');
            video.src = clip();
        }
        if (film && visible && !paused()) video.play().catch(() => {});
        else video.pause();
    }
    function stop() {
        unavailable = true;
        root.removeAttribute('data-scene');
        sync();
    }
    async function load() {
        if (!near || !wide.matches || !animated() || loading || unavailable || root.hasAttribute('data-scene')) return;
        loading = true;
        try {
            if (!startScene) {
                const probe = document.createElement('canvas').getContext('webgl2');
                if (!probe) { unavailable = true; return; }
                probe.getExtension('WEBGL_lose_context')?.loseContext();
                ({ startScene } = await import('./scene3d.js?v=52f5b7e9f1'));
            }
            if (!wide.matches || !animated()) return;
            root.dataset.scene = 'loading';
            await startScene();
            if (root.dataset.scene === 'loading' && root.dataset.started) root.dataset.scene = 'ready';
        } catch (error) {
            console.error('Unable to load the 3D scene', error);
            stop();
        } finally {
            loading = false;
        }
    }
    const reconcile = () => {
        if (!wide.matches || !animated()) root.removeAttribute('data-scene');
        activate(active);
        sync();
        load();
    };

    window.addEventListener('safyron:ready', () => {
        root.dataset.started = 'true';
        if (root.hasAttribute('data-scene')) root.dataset.scene = 'ready';
    });
    window.addEventListener('safyron:error', stop);
    video.addEventListener('playing', () => root.setAttribute('data-film', ''));
    // the shots of a clip all last the same time
    video.addEventListener('timeupdate', () => {
        if (!root.hasAttribute('data-film') || !video.duration) return;
        const lines = captions[active];
        const line = lines[Math.min(lines.length - 1, Math.floor(video.currentTime / video.duration * lines.length))];
        if (caption.textContent !== line) caption.textContent = line;
    });
    root.addEventListener('sceneshot', ({ detail }) => { caption.textContent = captions[+root.dataset.step][detail.shot]; });
    /* Points of interest: opening one stops the scene and shows what we do about it. */
    const card = root.querySelector('[data-scene-card]');
    let opener = null, stoppedByCard = false;
    function showCard(button) {
        if (opener) opener.removeAttribute('aria-expanded');
        opener = button;
        for (const article of card.querySelectorAll('[data-card]')) article.hidden = !button || article.dataset.card !== button.dataset.hotspot;
        card.hidden = !button;
        root.toggleAttribute('data-card-open', Boolean(button));
        if (button) button.setAttribute('aria-expanded', 'true');
    }
    function closeCard(resume) {
        if (card.hidden) return;
        const button = opener;
        showCard(null);
        if (resume && stoppedByCard && paused()) pause.click();
        stoppedByCard = false;
        if (resume && button && !button.hidden) button.focus();
    }
    for (const button of root.querySelectorAll('[data-hotspot]')) {
        button.addEventListener('click', () => {
            if (!paused()) { pause.click(); stoppedByCard = true; }
            showCard(button);
            card.querySelector('[data-card-close]').focus();
        });
    }
    card.querySelector('[data-card-close]').addEventListener('click', () => closeCard(true));
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !card.hidden) closeCard(true); });
    root.addEventListener('scenestep', () => closeCard(false));

    /* A window in the middle of the page plays the whole film: one continuous film with its commentary.
       The page only follows it, to show the words being said and to let the visitor move from part to part. */
    const dialog = root.querySelector('[data-scene-dialog]');
    if (dialog?.showModal) {
        const film = dialog.querySelector('[data-dialog-film]'), movie = film.querySelector('video');
        const parts = JSON.parse(film.dataset.parts), line = film.querySelector('[data-film-line]'), count = film.querySelector('[data-film-count]');
        const end = film.querySelector('[data-film-end]'), layers = film.querySelector('[data-film-layers]'), bar = film.querySelector('[data-film-bar]');
        const play = film.querySelector('[data-film-play]'), sound = film.querySelector('[data-film-sound]');
        let playing = -1, held = false;
        const part = () => parts.reduce((found, each, index) => each.at <= movie.currentTime + 0.05 ? index : found, 0);
        function follow() {
            const now = part();
            if (now !== playing) {
                playing = now;
                line.textContent = parts[now].text;
                count.textContent = `${now + 1} / ${parts.length}`;
            }
            // the logo and the slogan close the film, over its last words
            end.hidden = !(parts[now].clip === 'end' && movie.currentTime > parts[now].at + 4);
            // the three layers are named over the opening, one word after the other
            layers.hidden = parts[now].clip !== 'intro';
            layers.dataset.shown = Math.min(3, 1 + Math.floor((movie.currentTime - 0.3) / 0.75));
            if (movie.duration) bar.style.width = (100 * movie.currentTime / movie.duration).toFixed(2) + '%';
        }
        const start = () => movie.play().catch(() => {
            // a browser that refuses sound still plays the film, silent, with its words on screen
            movie.muted = true;
            sound.setAttribute('aria-pressed', 'true');
            movie.play().catch(() => {});
        });
        const go = (index) => { movie.currentTime = parts[Math.max(0, Math.min(parts.length - 1, index))].at; follow(); if (!movie.ended) start(); };
        movie.addEventListener('timeupdate', follow);
        for (const type of ['play', 'pause', 'ended']) movie.addEventListener(type, () => play.setAttribute('aria-pressed', String(movie.paused)));
        play.addEventListener('click', () => {
            if (movie.ended) movie.currentTime = 0;
            if (movie.paused) start(); else movie.pause();
        });
        movie.addEventListener('click', () => play.click());
        sound.addEventListener('click', () => { movie.muted = !movie.muted; sound.setAttribute('aria-pressed', String(movie.muted)); });
        const openFilm = () => {
            if (dialog.open) return;
            held = !paused();
            if (held) pause.click();
            dialog.showModal();
            if (!movie.src) movie.src = movie.dataset.wide && bigScreen() ? movie.dataset.wide : movie.dataset.src;
            playing = -1;
            follow();
            start();
        };
        root.querySelector('[data-scene-full]').addEventListener('click', openFilm);
        // a click on the picture, clip or live scene, opens the whole film
        video.addEventListener('click', openFilm);
        root.querySelector('.scene-stills').addEventListener('click', openFilm);
        root.addEventListener('scenefilm', openFilm);
        film.querySelector('[data-film-prev]').addEventListener('click', () => go(part() - 1));
        film.querySelector('[data-film-next]').addEventListener('click', () => go(part() + 1));
        dialog.querySelector('[data-dialog-close]').addEventListener('click', () => dialog.close());
        dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
        dialog.addEventListener('close', () => {
            movie.pause();
            if (movie.readyState) movie.currentTime = 0;
            if (held && paused()) pause.click();
            held = false;
        });
        root.setAttribute('data-taps', '');
    }

    pause.addEventListener('click', () => {
        root.toggleAttribute('data-paused');
        pause.setAttribute('aria-pressed', String(paused()));
        if (!paused()) { stoppedByCard = false; closeCard(false); }
        sync();
    });
    new IntersectionObserver(([entry]) => { near = entry.isIntersecting; sync(); load(); }, { rootMargin: '100% 0px' }).observe(root);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(root.querySelector('.scene-frame'));
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    motion.addEventListener('change', reconcile);
    wide.addEventListener('change', reconcile);
    connection?.addEventListener('change', reconcile);
    activate(0);
    readPosition();
}

const contact = document.querySelector('#enquiry');
if (contact) {
    const needs = [...contact.querySelectorAll('input[name="need"]')];
    const topic = new URLSearchParams(location.search).get('need');
    const selected = needs.find((input) => input.value === topic);
    if (selected) selected.checked = true;
    // what the visitor wrote in the chat
    try {
        const written = sessionStorage.getItem('enquiry');
        if (written) contact.elements.message.value ||= written;
        sessionStorage.removeItem('enquiry');
    } catch { /* private mode */ }

    if (contact.hasAttribute('data-contact-form')) {
        const status = contact.querySelector('[data-contact-status]');
        const submit = contact.querySelector('button[type="submit"]');
        const attachment = contact.elements.attachment;
        const validateNeeds = () => needs[0].setCustomValidity(
            needs.some((input) => input.checked) ? '' : contact.dataset.needError
        );
        const validateFile = () => attachment.setCustomValidity(
            attachment.files[0]?.size > 10 * 1024 * 1024 ? contact.dataset.fileError : ''
        );
        needs.forEach((input) => input.addEventListener('change', validateNeeds));
        attachment.addEventListener('change', validateFile);
        validateNeeds();

        contact.addEventListener('submit', async (event) => {
            event.preventDefault();
            validateNeeds();
            validateFile();
            if (!contact.reportValidity()) return;
            submit.disabled = true;
            status.textContent = '';
            try {
                const response = await fetch(contact.action, {
                    method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(contact)
                });
                if (!response.ok) throw new Error('Form service rejected the enquiry');
                contact.reset();
                validateNeeds();
                status.textContent = contact.dataset.success;
            } catch {
                status.textContent = contact.dataset.error;
            } finally {
                submit.disabled = false;
                status.focus();
            }
        });
    }
}

/* Search of the whole site, in the language of the page: the list of passages is fetched at the first use. */
{
    const box = document.querySelector('[data-search]'), field = box?.querySelector('[data-search-input]');
    if (box && typeof box.showModal === 'function') {
        const list = box.querySelector('[data-search-results]'), status = box.querySelector('[data-search-status]');
        // small letters, without accents nor Arabic vowel marks, so that "deluge" finds "Déluge"
        const flat = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
        let entries = null, loading = null;
        const load = () => loading ||= fetch(box.dataset.index).then((answer) => answer.ok ? answer.json() : Promise.reject()).then((rows) => { entries = rows.map((row) => ({ row, title: flat(row[0]), heading: flat(row[1]), text: flat(row[2]) })); })
            .catch(() => { loading = null; status.textContent = status.dataset.fail; });
        const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
        const show = () => {
            const words = flat(field.value).split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 1);
            list.replaceChildren();
            if (!words.length) { status.textContent = status.dataset.hint; return; }
            if (!entries) return;
            const hits = [];
            for (const entry of entries) {
                let score = 0;
                for (const word of words) {
                    const here = (entry.heading.includes(word) ? 6 : 0) + (entry.title.includes(word) ? 3 : 0) + (entry.text.includes(word) ? 1 : 0);
                    if (!here) { score = 0; break; }
                    score += here;
                }
                if (score) hits.push([score, entry]);
            }
            hits.sort((a, b) => b[0] - a[0]);
            status.textContent = hits.length ? '' : status.dataset.none;
            for (const [, { row: [title, heading, text, address], text: plain }] of hits.slice(0, 14)) {
                // the part of the text around the first word found; letters keep their place when accents go
                const at = Math.max(0, plain.indexOf(words[0])), from = Math.max(0, text.lastIndexOf(' ', Math.max(0, at - 50)));
                const part = (from ? '… ' : '') + text.slice(from, from + 170) + (text.length > from + 170 ? ' …' : '');
                const item = document.createElement('li'), link = document.createElement('a');
                link.href = box.dataset.base + address;
                link.innerHTML = `<small>${escape(title)}</small><b>${escape(heading || title)}</b>${text ? `<span>${escape(part)}</span>` : ''}`;
                item.append(link); list.append(item);
            }
        };
        field.addEventListener('input', show);
        for (const opener of document.querySelectorAll('[data-search-open]')) opener.addEventListener('click', () => { box.showModal(); field.focus(); show(); load().then(show); });
        box.addEventListener('click', (event) => { if (event.target === box) box.close(); });
        // a result on the page already open: the dialog closes and the page moves to it
        list.addEventListener('click', (event) => { const link = event.target.closest('a'); if (!link) return; box.close();
            if (link.pathname === location.pathname && link.hash) { event.preventDefault(); location.hash = link.hash; reveal(document.getElementById(decodeURIComponent(link.hash.slice(1)))); } });
    }
}

/* The glass shield of the three layers is drawn in 3D once its section comes near;
   its still picture stays for data saving or without WebGL. */
(() => {
    const root = document.querySelector('[data-shield]');
    if (!root || navigator.connection?.saveData || !('IntersectionObserver' in window)) return;
    const near = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        import('./shield3d.js?v=52f5b7e9f1').then(({ startShield }) => startShield(root, { still: matchMedia('(prefers-reduced-motion: reduce)').matches })).catch(() => {});
    }, { rootMargin: '500px 0px' });
    near.observe(root);
})();

/* The two arrows at the end of the news bar go back to the page before, or forward again. */
for (const arrow of document.querySelectorAll('[data-page-go]')) arrow.addEventListener('click', () => history.go(Number(arrow.dataset.pageGo)));
