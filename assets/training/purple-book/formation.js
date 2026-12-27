// Interactive parts of the frequency course: leak frequency, event tree, quiz.
{
    const $ = (id) => document.getElementById(id);
    // every text is given in French, English and Arabic; the page language picks one
    const L = (...texts) => texts[Math.max(0, ['fr', 'en', 'ar'].indexOf(document.documentElement.lang.slice(0, 2)))];
    const num = (value, digits = 1) => value.toLocaleString(L('fr-FR', 'en-GB', 'en-GB'), { minimumFractionDigits: digits, maximumFractionDigits: digits });
    const sup = (n) => `10<sup>${n < 0 ? '−' : ''}${Math.abs(n)}</sup>`;
    // scientific notation, always read left to right
    const sci = (value) => {
        if (!value) return '0';
        let power = Math.floor(Math.log10(value)), lead = Math.round(value / 10 ** power * 10) / 10;
        if (lead === 10) { lead = 1; power += 1; }
        return `<bdi dir="ltr" style="white-space:nowrap">${num(lead)} × ${sup(power)}</bdi>`;
    };
    const years = (value) => { const n = 1 / value, step = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return num(Math.round(n / step) * step, 0); };
    // pipe [rupture, leak] per metre and year, by diameter band
    const pipe = [[1e-6, 5e-6], [3e-7, 2e-6], [1e-7, 5e-7]];
    const segment = () => {
        const [l, v, p] = ['fg-l', 'fg-v', 'fg-p'].map((id) => +$(id).value);
        if (!(l >= 0 && v >= 0 && p >= 0 && l + v + p > 0)) { $('fg-out').textContent = L('Entrez au moins un équipement.', 'Enter at least one item.', 'أدخلوا عنصرا واحدا على الأقل.'); return; }
        const [rupture, leak] = pipe[+$('fg-d').value];
        const rows = [
            [L('Tube', 'Pipe', 'الأنبوب'), l * rupture, l * leak],
            [L('Réservoirs', 'Vessels', 'الخزانات'), v * 1e-6, v * 1e-5],
            [L('Pompes', 'Pumps', 'المضخات'), p * 1e-4, p * 4.4e-3]
        ];
        const big = rows.reduce((sum, row) => sum + row[1], 0), small = rows.reduce((sum, row) => sum + row[2], 0);
        const once = (value) => L(`1 chance sur ${years(value)} chaque année`, `1 chance in ${years(value)} each year`, `احتمال 1 من ${years(value)} كل سنة`);
        $('fg-out').innerHTML = `<div class="fm-scroll"><table class="fm-table"><thead><tr><th></th><th>${L('Rupture ou vidange', 'Rupture or full release', 'تمزق أو تفريغ كامل')}</th><th>${L('Fuite', 'Leak', 'تسرب')}</th></tr></thead><tbody>${rows.map(([name, a, b]) => `<tr><th>${name}</th><td>${sci(a)}</td><td>${sci(b)}</td></tr>`).join('')}<tr><th>${L('Total par an', 'Total per year', 'المجموع في السنة')}</th><td><strong>${sci(big)}</strong></td><td><strong>${sci(small)}</strong></td></tr></tbody></table></div><p>${L('Rupture', 'Rupture', 'التمزق')}${L(' : ', ': ', ': ')}${once(big)}. ${L('Fuite', 'Leak', 'التسرب')}${L(' : ', ': ', ': ')}${once(small)}.</p>`;
    };
    $('fg-form').addEventListener('input', segment);
    segment();
    const tree = () => {
        const [f, i, r, b] = ['fg-f', 'fg-i', 'fg-r', 'fg-b'].map((id) => +$(id).value);
        if (!(f > 0 && [i, r, b].every((p) => p >= 0 && p <= 1))) { $('fg-res').textContent = L('Entrez une fréquence, et des probabilités entre 0 et 1.', 'Enter a frequency, and probabilities between 0 and 1.', 'أدخلوا تكرارا واحتمالات بين 0 و1.'); return; }
        const ends = [[L('Feu immédiat', 'Immediate fire', 'حريق فوري'), i], [L('Feu ou explosion retardés', 'Delayed fire or explosion', 'حريق أو انفجار متأخر'), (1 - i) * r], [L('Nuage sans feu', 'Cloud without fire', 'سحابة دون حريق'), (1 - i) * (1 - r)]];
        $('fg-res').innerHTML = `<div class="fm-scroll"><table class="fm-table"><thead><tr><th>${L('Par an', 'Per year', 'في السنة')}</th><th>${L('Fuite coupée', 'Leak isolated', 'تسرب معزول')}</th><th>${L('Fuite longue', 'Long leak', 'تسرب طويل')}</th></tr></thead><tbody>${ends.map(([name, p]) => `<tr><th>${name}</th><td>${sci(f * 1e-6 * p * (1 - b))}</td><td>${sci(f * 1e-6 * p * b)}</td></tr>`).join('')}</tbody></table></div><p>${L('Somme des six', 'Sum of the six', 'مجموع النهايات الست')}${L(' : ', ': ', ': ')}${sci(f * 1e-6)}.</p>`;
    };
    $('fg-tree').addEventListener('input', tree);
    for (const id of ['fg-form', 'fg-tree']) $(id).addEventListener('submit', (event) => event.preventDefault());
    tree();
    const quiz = L([
        ['Un tube de 100 mm mesure 50 m. Fréquence de rupture, à 3 × 10⁻⁷ par mètre et par an ?', ['3 × 10⁻⁷ par an', '1,5 × 10⁻⁵ par an', '1,5 × 10⁻⁴ par an'], 1, '50 × 3 × 10⁻⁷ = 1,5 × 10⁻⁵ par an.'],
        ['Une fréquence de 10⁻⁴ par an veut dire :', ['Un accident dans 10 000 ans, pas avant', 'Une chance sur 10 000 chaque année', '10 accidents par an'], 1, 'L’accident peut arriver la première année.'],
        ['L’inspection trouve une forte corrosion sur une ligne. Que faire de la fréquence de base ?', ['La garder', 'L’augmenter et traiter la corrosion', 'La diviser par dix'], 1, 'La valeur de base suppose une corrosion maîtrisée. Le Purple Book parle d’un facteur de 3 à 10.'],
        ['Fuite à 10⁻⁵ par an, feu immédiat 0,5, feu retardé 0,4 sinon. Fréquence du feu retardé ?', ['2 × 10⁻⁶', '4 × 10⁻⁶', '5 × 10⁻⁶'], 0, '10⁻⁵ × 0,5 × 0,4 = 2 × 10⁻⁶ par an.'],
        ['Deux bases donnent des valeurs différentes pour le même réservoir. Que faire ?', ['Prendre la plus basse', 'Faire la moyenne', 'Suivre celle que demande l’autorité et l’écrire'], 2, 'Une base se choisit avant le calcul, pas après le résultat.']
    ], [
        ['A 100 mm pipe is 50 m long. Rupture frequency, at 3 × 10⁻⁷ per metre per year?', ['3 × 10⁻⁷ per year', '1.5 × 10⁻⁵ per year', '1.5 × 10⁻⁴ per year'], 1, '50 × 3 × 10⁻⁷ = 1.5 × 10⁻⁵ per year.'],
        ['A frequency of 10⁻⁴ per year means:', ['One accident in 10,000 years, not before', 'One chance in 10,000 each year', '10 accidents per year'], 1, 'The accident can happen in the first year.'],
        ['Inspection finds heavy corrosion on a line. What do you do with the base frequency?', ['Keep it', 'Raise it and treat the corrosion', 'Divide it by ten'], 1, 'The base value assumes that corrosion is under control. The Purple Book speaks of a factor of 3 to 10.'],
        ['Leak at 10⁻⁵ per year, immediate fire 0.5, delayed fire 0.4 otherwise. Frequency of the delayed fire?', ['2 × 10⁻⁶', '4 × 10⁻⁶', '5 × 10⁻⁶'], 0, '10⁻⁵ × 0.5 × 0.4 = 2 × 10⁻⁶ per year.'],
        ['Two databases give different values for the same vessel. What do you do?', ['Take the lower one', 'Take the average', 'Follow the one the authority asks for and write it down'], 2, 'A database is chosen before the calculation, not after the result.']
    ], [
        ['أنبوب قطره 100 مم وطوله 50 م. ما تكرار التمزق إذا كانت القيمة \u20663 × 10⁻⁷\u2069 لكل متر في السنة؟', ['\u20663 × 10⁻⁷\u2069 في السنة', '\u20661.5 × 10⁻⁵\u2069 في السنة', '\u20661.5 × 10⁻⁴\u2069 في السنة'], 1, 'الحساب: \u206650 × 3 × 10⁻⁷ = 1.5 × 10⁻⁵\u2069 في السنة.'],
        ['ماذا يعني تكرار قدره \u206610⁻⁴\u2069 في السنة؟', ['حادث واحد بعد 10000 سنة وليس قبلها', 'احتمال 1 من 10000 كل سنة', '10 حوادث في السنة'], 1, 'قد يقع الحادث في السنة الأولى.'],
        ['وجد التفتيش تآكلا شديدا في أحد الخطوط. ماذا نفعل بالتكرار الأساسي؟', ['نبقيه كما هو', 'نرفعه ونعالج التآكل', 'نقسمه على عشرة'], 1, 'القيمة الأساسية تفترض أن التآكل تحت السيطرة. ويذكر Purple Book معاملا من 3 إلى 10.'],
        ['تسرب بتكرار \u206610⁻⁵\u2069 في السنة، حريق فوري 0.5، وإلا حريق متأخر 0.4. ما تكرار الحريق المتأخر؟', ['\u20662 × 10⁻⁶\u2069', '\u20664 × 10⁻⁶\u2069', '\u20665 × 10⁻⁶\u2069'], 0, 'الحساب: \u206610⁻⁵ × 0.5 × 0.4 = 2 × 10⁻⁶\u2069 في السنة.'],
        ['تعطي قاعدتا بيانات قيمتين مختلفتين للخزان نفسه. ماذا نفعل؟', ['نأخذ الأقل', 'نحسب المتوسط', 'نتبع القاعدة التي تطلبها السلطة ونكتبها'], 2, 'تختار القاعدة قبل الحساب وليس بعد النتيجة.']
    ]);
    $('fm-quiz').innerHTML = quiz.map(([question, answers], i) => `<fieldset class="fm-quiz-q"><legend>${question}</legend>${answers.map((answer, j) => `<button type="button" data-q="${i}" data-a="${j}">${answer}</button>`).join('')}<p aria-live="polite"></p></fieldset>`).join('');
    $('fm-quiz').addEventListener('click', (event) => {
        const button = event.target.closest('button');
        if (!button) return;
        const [, , right, why] = quiz[button.dataset.q], ok = +button.dataset.a === right, box = button.parentElement;
        box.querySelectorAll('button').forEach((item) => { item.className = ''; });
        button.className = ok ? 'ok' : 'no';
        box.querySelector('p').textContent = ok ? `${L('Exact.', 'Correct.', 'صحيح.')} ${why}` : L('Pas tout à fait. Essayez encore.', 'Not quite. Try again.', 'ليس تماما. حاولوا مرة أخرى.');
    });
}
