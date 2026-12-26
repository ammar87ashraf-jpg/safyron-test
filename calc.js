/* Preliminary calculators of the Tools page. Everything is computed in the browser:
   nothing typed here is sent anywhere. The page (site/tools.js) holds the fields and
   the texts; this file reads the fields by id, computes, and fills the results. */

const numberFormat = (digits) => new Intl.NumberFormat(document.documentElement.lang === 'ar' ? 'ar-u-nu-latn' : document.documentElement.lang,
    { maximumFractionDigits: digits, minimumFractionDigits: 0 });
const show = (value, digits = 2) => numberFormat(digits).format(value);

/* Hazen-Williams loss in bar per metre: Q in L/min, d in mm. */
const friction = (q, c, d) => 6.05e5 * q ** 1.85 / (c ** 1.85 * d ** 4.87);
const velocity = (q, d) => (q / 60000) / (Math.PI * (d / 1000) ** 2 / 4);

const compute = {
    hw({ q, d, c, len, eq, dz }) {
        const j = friction(q, c, d), pf = j * (len + eq), ps = 0.0981 * dz;
        return { v: velocity(q, d), j: j * 100, pf, ps, pt: pf + ps };
    },
    dia({ q, vmax }, form) {
        const dmin = Math.sqrt(4 * (q / 60000) / (Math.PI * vmax)) * 1000;
        const option = form.elements.series.selectedOptions[0];
        const { c, sizes } = JSON.parse(option.dataset.sizes);
        const found = sizes.find(([, d]) => d >= dmin);
        if (!found) return { dmin, size: '—', v: NaN, j: NaN };
        const [name, d] = found;
        return { dmin, size: name + ' · Ø ' + show(d, 1) + ' mm', v: velocity(q, d), j: friction(q, c, d) * 100 };
    },
    spray({ area, dens, extra, time }) {
        const qs = area * dens, qt = qs + extra;
        return { qs, qt, qh: qt * 0.06, vol: qt * time / 1000 };
    },
    sprk({ dens, area, hose, margin, time }) {
        const qs = dens * area * (1 + margin / 100), qt = qs + hose;
        return { qs, qt, qh: qt * 0.06, vol: qt * time / 1000 };
    },
    gas({ vol, temp, conc, alt, cyl, fill, content }, form) {
        const { kind, k1, k2 } = JSON.parse(form.elements.agent.selectedOptions[0].dataset.set);
        const s = k1 + k2 * temp;
        if (!(conc > 0 && conc < 100) || !(s > 0)) return null;
        const inert = kind === 'inert';
        const qty = (inert ? 2.303 * ((k1 + k2 * 21) / s) * Math.log10(100 / (100 - conc)) * vol : vol / s * conc / (100 - conc)) * alt;
        const each = inert ? content : cyl * fill;
        const n = each > 0 ? Math.ceil(qty / each - 1e-9) : NaN;
        return { s, qty, n, held: n * each };
    }
};
const digits = { v: 2, j: 3, pf: 2, ps: 2, pt: 2, dmin: 1, qs: 0, qt: 0, qh: 1, vol: 0, s: 4, qty: 1, n: 0, held: 1 };

for (const form of document.querySelectorAll('[data-calc]')) {
    const id = form.dataset.calc;
    const fields = [...form.querySelectorAll('input[type="number"]')];
    const update = () => {
        const kind = form.elements.agent ? JSON.parse(form.elements.agent.selectedOptions[0].dataset.set).kind : '';
        for (const row of form.querySelectorAll('[data-kind]')) row.hidden = row.dataset.kind !== kind;
        for (const unit of form.querySelectorAll('[data-inert]')) unit.textContent = kind === 'inert' ? unit.dataset.inert : unit.dataset.unit;
        const values = {};
        let complete = true;
        for (const field of fields) {
            const used = !field.closest('[hidden]'), value = field.value === '' ? NaN : Number(field.value);
            const valid = Number.isFinite(value) && (field.dataset.signed !== undefined || value >= 0);
            values[field.name] = valid ? value : field.dataset.optional !== undefined || !used ? 0 : NaN;
            if (used && field.dataset.optional === undefined && !valid) complete = false;
            field.toggleAttribute('aria-invalid', used && field.value !== '' && !valid);
        }
        // a zero where the formula divides by it is as empty as no value
        if (['q', 'd', 'c', 'vmax', 'area', 'dens', 'time', 'vol', 'alt', 'conc'].some((name) => name in values && !(values[name] > 0))) complete = false;
        const result = complete ? compute[id](values, form) : null;
        for (const out of form.querySelectorAll('[data-out]')) {
            const value = result ? result[out.dataset.out] : null;
            out.textContent = value == null || (typeof value === 'number' && !Number.isFinite(value)) ? '—' : typeof value === 'number' ? show(value, digits[out.dataset.out]) : value;
        }
        // a calculation counts as finished when its main results are there
        form.toggleAttribute('data-ready', Boolean(result) && [...form.querySelectorAll('.calc-main [data-out]')].every((out) => out.textContent !== '—'));
    };
    form.addEventListener('input', (event) => {
        const field = event.target;
        if (field.tagName === 'SELECT' && field.selectedOptions[0].dataset.set && field.name !== 'agent') {
            for (const [name, value] of Object.entries(JSON.parse(field.selectedOptions[0].dataset.set))) form.elements[name].value = value;
        } else if (field.tagName === 'INPUT') {
            // a value typed by hand is no longer the one of the list
            for (const list of form.querySelectorAll('select')) {
                if (list.name !== 'agent' && list.name !== 'series' && Object.keys(JSON.parse(list.selectedOptions[0].dataset.set || '{}')).includes(field.name)) list.value = '';
            }
            if ((field.name === 'td' || field.name === 'th') && form.elements.td.value > 0 && form.elements.th.value > 0) {
                form.elements.area.value = Math.round(Math.PI * form.elements.td.value * form.elements.th.value * 10) / 10;
            }
        }
        update();
    });
    form.addEventListener('submit', (event) => event.preventDefault());
    form.addEventListener('reset', () => setTimeout(update));
    update();
}

/* The report repeats, for every finished calculation, what was typed and what came out. */
const report = document.querySelector('[data-calc-report]');
if (report) {
    // at the top of the page, so that printing can leave everything else out
    document.body.append(report);
    addEventListener('afterprint', () => document.documentElement.classList.remove('calc-printing'));
    document.querySelector('[data-calc-print]').addEventListener('click', () => {
        const ready = [...document.querySelectorAll('[data-calc][data-ready]')];
        const status = document.querySelector('[data-calc-status]');
        status.hidden = ready.length > 0;
        if (!ready.length) return;
        const head = document.querySelector('[data-calc-head]');
        const line = (label, value) => { const row = document.createElement('tr'); row.append(cell('th', label), cell('td', value)); return row; };
        const cell = (tag, text) => { const item = document.createElement(tag); item.textContent = text; if (tag === 'td') item.dir = 'auto'; return item; };
        const body = report.querySelector('[data-report-body]');
        body.replaceChildren();
        const about = document.createElement('table');
        for (const input of head.querySelectorAll('input')) if (input.value.trim()) about.append(line(input.closest('label').querySelector('.calc-label').textContent, input.value.trim()));
        about.append(line(report.dataset.date, new Intl.DateTimeFormat(document.documentElement.lang, { dateStyle: 'long' }).format(new Date())));
        body.append(about);
        for (const form of ready) {
            const part = document.createElement('section');
            const title = document.createElement('h3');
            title.textContent = form.querySelector('h3').textContent;
            const given = document.createElement('table'), found = document.createElement('table');
            for (const row of form.querySelectorAll('.calc-fields label')) {
                if (row.hidden) continue;
                const field = row.querySelector('input, select');
                if (field.value === '') continue;
                const unit = row.querySelector('.calc-unit');
                given.append(line(row.querySelector('.calc-label').textContent, field.tagName === 'SELECT' ? field.selectedOptions[0].textContent : field.value + (unit ? ' ' + unit.textContent : '')));
            }
            for (const row of form.querySelectorAll('.calc-results div')) found.append(line(row.querySelector('dt').textContent, row.querySelector('dd').textContent));
            const captions = report.dataset.captions.split('|');
            given.createCaption().textContent = captions[0];
            found.createCaption().textContent = captions[1];
            const formula = document.createElement('p');
            formula.className = 'calc-formula';
            formula.dir = 'ltr';
            formula.textContent = form.querySelector('.calc-formula').textContent;
            const note = document.createElement('p');
            note.textContent = form.querySelector('.calc-note').textContent;
            part.append(title, given, found, formula, note);
            body.append(part);
        }
        document.documentElement.classList.add('calc-printing');
        window.print();
    });
}
