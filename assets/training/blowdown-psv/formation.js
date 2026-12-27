// Interactive parts of the blowdown and relief valve course: 15-minute target, back pressure, quiz.
{
    const $ = (id) => document.getElementById(id);
    // every text is given in French, English and Arabic; the page language picks one
    const L = (...texts) => texts[Math.max(0, ['fr', 'en', 'ar'].indexOf(document.documentElement.lang.slice(0, 2)))];
    const num = (value, digits = 1) => value.toLocaleString(L('fr-FR', 'en-GB', 'en-GB'), { minimumFractionDigits: digits, maximumFractionDigits: digits });
    const bar = L('bar', 'bar', 'بار');
    const target = () => {
        const p = +$('fb-p').value;
        if (!(p >= 1 && p <= 400)) { $('fb-out').textContent = L('Entrez une pression de 1 à 400 bar.', 'Enter a pressure from 1 to 400 bar.', 'أدخلوا ضغطا من 1 إلى 400 بار.'); $('fb-curve').innerHTML = ''; return; }
        const goal = Math.min(p / 2, 6.9);
        // absolute pressure falls as an exponential that meets the target at 15 minutes
        const rate = Math.log((p + 1.013) / (goal + 1.013)) / 15;
        const at = (t) => (p + 1.013) * Math.exp(-rate * t) - 1.013;
        const x = (t) => 50 + t * 26, y = (v) => 190 - v / p * 160;
        let line = '';
        for (let t = 0; t <= 20; t += .5) line += `${t ? 'L' : 'M'}${x(t).toFixed(1)} ${y(Math.max(0, at(t))).toFixed(1)}`;
        const half = p / 2 <= 6.9
            ? L('La moitié de la pression de calcul est la valeur la plus basse.', 'Half of the design pressure is the lower value.', 'نصف الضغط التصميمي هو القيمة الأدنى.')
            : L('La limite de 6,9 bar est la valeur la plus basse.', 'The 6.9 bar limit is the lower value.', 'الحد 6.9 بار هو القيمة الأدنى.');
        $('fb-out').innerHTML = `<p class="fx-big">${num(goal)} ${L('bar effectifs', 'bar gauge', 'بار مقياسي')}</p><p>${half} ${L(`À 5 minutes, la pression serait d’environ ${num(at(5))} bar.`, `At 5 minutes, the pressure would be about ${num(at(5))} bar.`, `عند 5 دقائق يكون الضغط نحو ${num(at(5))} بار.`)}</p>`;
        const label = L(`Pression de ${num(p)} bar au départ, ${num(goal)} bar à 15 minutes`, `Pressure ${num(p)} bar at the start, ${num(goal)} bar at 15 minutes`, `الضغط ${num(p)} بار في البداية و${num(goal)} بار عند 15 دقيقة`);
        $('fb-curve').innerHTML = `<svg class="fx-curve" viewBox="0 0 620 230" role="img" aria-label="${label}"><path class="a-dim" d="M50 20V190H590"/><path class="a-dim s-dash" d="M${x(15)} 190V${y(goal)}H50"/><path class="a-blue" d="${line}"/><text x="58" y="26">${num(p, 0)} ${bar}</text><text x="${x(15) + 8}" y="${Math.min(y(goal) - 10, 176)}">${num(goal)} ${bar}</text><text x="${x(15) - 24}" y="212">15 ${L('min', 'min', 'د')}</text><text x="46" y="212">0</text></svg>`;
    };
    $('fb-p').addEventListener('input', target);
    target();
    const relief = () => {
        const [s, c, v, b] = ['fb-s', 'fb-c', 'fb-v', 'fb-b'].map((id) => +$(id).value);
        if (!(s > 0 && c >= 0 && v >= 0 && b >= 0 && c + v + b < s)) { $('fb-res').textContent = L('La contre-pression totale doit rester sous la pression de réglage.', 'The total back pressure must stay below the set pressure.', 'يجب أن يبقى الضغط الخلفي الكلي أقل من ضغط الضبط.'); return; }
        const total = (c + v + b) / s * 100, own = (v + b) / s * 100, e = 1e-9;
        const yes = ['g', L('Possible', 'Possible', 'ممكن')], maybe = ['w', L('À confirmer', 'To be confirmed', 'يحتاج إلى تأكيد')], no = ['x', L('À écarter', 'Rule out', 'مستبعد')];
        const bench = c ? L(`Ressort à régler à ${num(s - c)} bar au banc. `, `Set the spring at ${num(s - c)} bar on the bench. `, `يضبط النابض على ${num(s - c)} بار على منصة الاختبار. `) : '';
        const drift = v ? L(`L’ouverture peut glisser jusqu’à ${num(s + v)} bar.`, `The opening can drift up to ${num(s + v)} bar.`, `قد يرتفع ضغط الفتح حتى ${num(s + v)} بار.`) : L(`Part variable et engendrée : ${num(own, 0)} %.`, `Variable and built-up part: ${num(own, 0)}%.`, `الجزء المتغير والمتولد: ${num(own, 0)}%.`);
        const rows = [
            [L('Classique', 'Conventional', 'تقليدي'), own <= 10 + e ? yes : no, bench + drift],
            [L('Équilibrée à soufflet', 'Balanced bellows', 'متوازن بمنفاخ'), total <= 30 + e ? yes : total <= 50 + e ? maybe : no, L('Appliquer le coefficient Kb du fabricant.', 'Apply the manufacturer’s Kb factor.', 'يطبق معامل Kb من الصانع.')],
            [L('Pilotée', 'Pilot-operated', 'موجه بصمام دليلي'), yes, L('Si le fluide reste propre et ne gèle pas dans le pilote.', 'If the fluid stays clean and does not freeze in the pilot.', 'إذا بقي المائع نظيفا ولم يتجمد في الصمام الدليلي.')]
        ];
        $('fb-res').innerHTML = `<p class="fx-big">${L(`Contre-pression totale : ${num(total, 0)} %`, `Total back pressure: ${num(total, 0)}%`, `الضغط الخلفي الكلي: ${num(total, 0)}%`)}</p>` + rows.map(([name, [mark, word], note]) => `<p><strong>${name}${L(' : ', ': ', ': ')}<span class="${mark}">${word}</span>.</strong> ${note}</p>`).join('');
    };
    $('fb-psv').addEventListener('input', relief);
    for (const id of ['fb-form', 'fb-psv']) $(id).addEventListener('submit', (event) => event.preventDefault());
    relief();
    const quiz = L([
        ['Pression de calcul de 10 bar effectifs. Quel est l’objectif à 15 minutes ?', ['6,9 bar', '5 bar', '1 bar'], 1, 'La moitié de 10 bar, soit 5 bar, est plus basse que 6,9 bar.'],
        ['Pourquoi éloigner l’orifice de la BDV ?', ['Pour réduire le débit', 'Pour éviter que le froid gèle la vanne', 'Pour gagner de la place'], 1, 'Le gaz se refroidit à l’orifice et le froid remonte dans le métal.'],
        ['La vanne d’isolement avant une BDV doit être :', ['LO, à passage intégral', 'LC', 'Sans repère'], 0, 'Fermée, elle supprime le blowdown. À passage réduit, elle limite le débit.'],
        ['La contre-pression superposée varie de 0 à 30 % du réglage. Quelle soupape écarter ?', ['La classique', 'Celle à soufflet', 'La pilotée'], 0, 'Son point d’ouverture bougerait avec le collecteur.'],
        ['Réglage voulu de 20 bar, contre-pression constante de 2 bar, soupape classique. Réglage au banc ?', ['22 bar', '20 bar', '18 bar'], 2, 'La contre-pression aide le ressort : 20 − 2 = 18 bar.']
    ], [
        ['Design pressure of 10 bar gauge. What is the 15-minute target?', ['6.9 bar', '5 bar', '1 bar'], 1, 'Half of 10 bar, that is 5 bar, is lower than 6.9 bar.'],
        ['Why keep the orifice away from the BDV?', ['To reduce the flow', 'To stop the cold from freezing the valve', 'To save space'], 1, 'The gas cools at the orifice and the cold travels back through the metal.'],
        ['The isolation valve before a BDV must be:', ['LO, full bore', 'LC', 'Unmarked'], 0, 'Closed, it removes the blowdown. With a reduced bore, it limits the flow.'],
        ['Superimposed back pressure varies from 0 to 30% of the set pressure. Which relief valve do you rule out?', ['The conventional one', 'The bellows one', 'The pilot-operated one'], 0, 'Its opening point would move with the header.'],
        ['Required set pressure 20 bar, constant back pressure 2 bar, conventional valve. Bench setting?', ['22 bar', '20 bar', '18 bar'], 2, 'The back pressure helps the spring: 20 − 2 = 18 bar.']
    ], [
        ['الضغط التصميمي 10 بار مقياسي. ما الهدف عند 15 دقيقة؟', ['6.9 بار', '5 بار', '1 بار'], 1, 'نصف 10 بار هو 5 بار، وهو أقل من 6.9 بار.'],
        ['لماذا نبعد فتحة التقييد عن BDV؟', ['لتقليل التدفق', 'لمنع البرودة من تجميد الصمام', 'لتوفير المساحة'], 1, 'يبرد الغاز عند الفتحة وتعود البرودة عبر المعدن.'],
        ['صمام العزل قبل BDV يجب أن يكون:', ['LO وكامل الفتحة', 'LC', 'دون علامة'], 0, 'إذا أغلق ألغى خفض الضغط. وإذا كانت فتحته مصغرة حد من التدفق.'],
        ['يتغير الضغط الخلفي القائم من 0 إلى 30% من ضغط الضبط. أي صمام نستبعد؟', ['التقليدي', 'ذو المنفاخ', 'الموجه بصمام دليلي'], 0, 'لأن نقطة فتحه ستتحرك مع ضغط المجمع.'],
        ['ضغط الضبط المطلوب 20 بار والضغط الخلفي ثابت 2 بار والصمام تقليدي. على كم نضبطه في منصة الاختبار؟', ['22 بار', '20 بار', '18 بار'], 2, 'الضغط الخلفي يساعد النابض: نطرح 2 من 20 فنحصل على 18 بار.']
    ]);
    $('fm-quiz').innerHTML = quiz.map(([question, answers], i) => `<fieldset class="fm-quiz-q"><legend>${question}</legend>${answers.map((answer, j) => `<button type="button" data-q="${i}" data-a="${j}">${answer}</button>`).join('')}<p aria-live="polite"></p></fieldset>`).join('');
    $('fm-quiz').addEventListener('click', (event) => {
        const button = event.target.closest('button');
        if (!button) return;
        const [, , right, why] = quiz[button.dataset.q], ok = +button.dataset.a === right, box = button.parentElement;
        box.querySelectorAll('button').forEach((item) => { item.className = ''; });
        button.className = ok ? 'ok' : 'no';
        box.querySelector('p').textContent = ok ? `${L('Exact.', 'Correct.', 'صحيح.')} ${why}` : L('Pas tout à fait. Essayez encore.', 'Not quite. Try again.', 'ليس تماما. حاولوا مرة أخرى.');
    });
}
