// Interactive parts of the software course: hydraulic check, dispersion check, quiz.
{
    const $ = (id) => document.getElementById(id);
    // every text is given in French, English and Arabic; the page language picks one
    const L = (...texts) => texts[Math.max(0, ['fr', 'en', 'ar'].indexOf(document.documentElement.lang.slice(0, 2)))];
    const num = (value, digits = 1) => value.toLocaleString(L('fr-FR', 'en-GB', 'en-GB'), { minimumFractionDigits: digits, maximumFractionDigits: digits });
    const read = (ids) => ids.map((id) => +$(id).value);
    const bar = L('bar', 'bar', 'بار');
    const loss = () => {
        const [q, d, l, c] = read(['fl-q', 'fl-d', 'fl-l', 'fl-c']);
        if (!(q > 0 && d > 0 && l > 0)) { $('fl-loss').textContent = L('Entrez un débit, un diamètre et une longueur.', 'Enter a flow, a diameter and a length.', 'أدخلوا التدفق والقطر والطول.'); return; }
        const p = 6.05e5 * l * q ** 1.85 / (c ** 1.85 * d ** 4.87), speed = q / 60000 / (Math.PI * (d / 2000) ** 2);
        $('fl-loss').innerHTML = `<p class="fx-big">${num(p, 2)} ${bar}</p><p>${L(`Soit ${num(p / l * 1000, 0)} mbar par mètre. L’eau va à ${num(speed)} m/s.`, `That is ${num(p / l * 1000, 0)} mbar per metre. The water moves at ${num(speed)} m/s.`, `أي ${num(p / l * 1000, 0)} ملي بار لكل متر. سرعة الماء ${num(speed)} م/ث.`)}</p>`;
    };
    $('fl-pipe').addEventListener('input', loss);
    loss();
    const flux = () => {
        const [p, x, r] = read(['fl-p', 'fl-x', 'fl-r']);
        if (!(p > 0 && x > 0 && x <= 1 && r > 0)) { $('fl-flux').textContent = L('Entrez une puissance, une part entre 0 et 1 et une distance.', 'Enter a power, a fraction between 0 and 1 and a distance.', 'أدخلوا القدرة ونسبة بين 0 و1 والمسافة.'); return; }
        const q = x * p * 1000 / (4 * Math.PI * r * r), unit = L('kW/m²', 'kW/m²', 'كيلوواط/م²');
        // French effect thresholds for people, long exposure
        const [mark, text] = q >= 8 ? ['x', L('Au-dessus du seuil des effets létaux significatifs (8).', 'Above the threshold for significant lethal effects (8).', 'فوق حد التأثيرات القاتلة الكبيرة (8).')]
            : q >= 5 ? ['x', L('Au-dessus du seuil des effets létaux (5).', 'Above the threshold for lethal effects (5).', 'فوق حد التأثيرات القاتلة (5).')]
                : q >= 3 ? ['w', L('Au-dessus du seuil des effets irréversibles (3).', 'Above the threshold for irreversible effects (3).', 'فوق حد التأثيرات الدائمة (3).')]
                    : ['g', L('Sous le seuil des effets irréversibles (3).', 'Below the threshold for irreversible effects (3).', 'تحت حد التأثيرات الدائمة (3).')];
        const reach = [8, 5, 3].map((limit) => num(Math.sqrt(x * p * 1000 / (4 * Math.PI * limit)), 0));
        $('fl-flux').innerHTML = `<p class="fx-big">${num(q)} ${unit}</p><p><strong class="${mark}">${text}</strong></p><p>${L(`Distances calculées pour 8, 5 et 3 kW/m² : ${reach[0]}, ${reach[1]} et ${reach[2]} m.`, `Distances calculated for 8, 5 and 3 kW/m²: ${reach[0]}, ${reach[1]} and ${reach[2]} m.`, `المسافات المحسوبة عند 8 و5 و3 كيلوواط/م²: ${reach[0]} و${reach[1]} و${reach[2]} م.`)}</p>`;
    };
    $('fl-fire').addEventListener('input', flux);
    for (const id of ['fl-pipe', 'fl-fire']) $(id).addEventListener('submit', (event) => event.preventDefault());
    flux();
    const quiz = L([
        ['Vous avez entré le diamètre nominal au lieu du diamètre intérieur, plus petit. Que devient la perte de charge calculée ?', ['Elle est trop faible', 'Elle est trop forte', 'Elle ne change pas'], 0, 'Un tube plus large sur le papier freine moins l’eau. Le réseau réel aura moins de pression.'],
        ['À 20 m d’un feu, le flux est de 8 kW/m². Que vaut-il à 40 m ?', ['4 kW/m²', '2 kW/m²', '1 kW/m²'], 1, 'Distance doublée, flux divisé par quatre.'],
        ['On veut la concentration à 30 m d’une fuite de GPL, entre deux bâtiments. Le modèle gaussien convient-il ?', ['Oui, il est rapide', 'Non, trop près, gaz lourd et obstacles'], 1, 'Trois hypothèses du modèle sont fausses en même temps.'],
        ['Un logiciel est « validé ». Que faut-il demander ?', ['Pour quelle grandeur et quelle échelle', 'Son prix', 'Rien, il est validé'], 0, 'La validation porte sur une grandeur et un domaine, jamais sur tout.'],
        ['Votre calcul à la main donne 0,6 bar et le logiciel 6 bar. Que faire d’abord ?', ['Garder la valeur la plus sûre', 'Faire la moyenne', 'Chercher une erreur d’unité ou de donnée'], 2, 'Un facteur dix vient souvent d’une entrée.']
    ], [
        ['You entered the nominal diameter instead of the inside diameter, which is smaller. What happens to the calculated pressure loss?', ['It is too low', 'It is too high', 'It does not change'], 0, 'A pipe that is wider on paper slows the water less. The real system will have less pressure.'],
        ['At 20 m from a fire, the heat flux is 8 kW/m². What is it at 40 m?', ['4 kW/m²', '2 kW/m²', '1 kW/m²'], 1, 'Twice the distance, a quarter of the flux.'],
        ['You want the concentration 30 m from an LPG leak, between two buildings. Is the Gaussian model suitable?', ['Yes, it is fast', 'No, too close, heavy gas and obstacles'], 1, 'Three assumptions of the model are wrong at the same time.'],
        ['A program is “validated”. What should you ask?', ['For which quantity and at which scale', 'Its price', 'Nothing, it is validated'], 0, 'Validation covers one quantity and one range, never everything.'],
        ['Your hand calculation gives 0.6 bar and the software 6 bar. What do you do first?', ['Keep the safer value', 'Take the average', 'Look for a unit or input error'], 2, 'A factor of ten often comes from an input.']
    ], [
        ['أدخلتم القطر الاسمي بدل القطر الداخلي وهو أصغر. ماذا يحدث لفقد الضغط المحسوب؟', ['يكون أقل من الحقيقي', 'يكون أكبر من الحقيقي', 'لا يتغير'], 0, 'الأنبوب الأوسع على الورق يعيق الماء أقل. وستكون الشبكة الحقيقية بضغط أقل.'],
        ['على بعد 20 م من حريق يبلغ التدفق الحراري 8 كيلوواط/م². كم يبلغ على بعد 40 م؟', ['4 كيلوواط/م²', '2 كيلوواط/م²', '1 كيلوواط/م²'], 1, 'إذا تضاعفت المسافة انخفض التدفق إلى الربع.'],
        ['نريد التركيز على بعد 30 م من تسرب غاز بترول مسال بين مبنيين. هل يناسب النموذج الغاوسي؟', ['نعم، لأنه سريع', 'لا، المسافة قريبة والغاز ثقيل وهناك عوائق'], 1, 'ثلاث فرضيات من النموذج خاطئة في الوقت نفسه.'],
        ['قيل إن البرنامج معتمد بالتجارب. ماذا نسأل؟', ['لأي كمية وعلى أي مقياس', 'عن سعره', 'لا شيء، فهو معتمد'], 0, 'المقارنة بالتجارب تخص كمية محددة ومجالا محددا، ولا تشمل كل شيء أبدا.'],
        ['حسابكم اليدوي يعطي 0.6 بار والبرنامج 6 بار. ماذا نفعل أولا؟', ['نأخذ القيمة الأكثر أمانا', 'نحسب المتوسط', 'نبحث عن خطأ في الوحدات أو المدخلات'], 2, 'فرق بعشرة أضعاف سببه غالبا أحد المدخلات.']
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
