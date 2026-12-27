// Interactive parts of the sprinkler course: flow by K-factor, spacing check, quiz.
{
    const $ = (id) => document.getElementById(id);
    // every text is given in French, English and Arabic; the page language picks one
    const L = (...texts) => texts[Math.max(0, ['fr', 'en', 'ar'].indexOf(document.documentElement.lang.slice(0, 2)))];
    const num = (value, digits = 1) => value.toLocaleString(L('fr-FR', 'en-GB', 'en-GB'), { minimumFractionDigits: digits, maximumFractionDigits: digits });
    const K = [[2.8, 40], [4.2, 60], [5.6, 80], [8, 115], [11.2, 160], [14, 200], [16.8, 240], [22.4, 320], [25.2, 360]];
    const flow = () => {
        const p = +$('fm-p').value;
        $('fm-pv').textContent = `${num(p)} ${L('bar', 'bar', 'بار')} (${L('', '', '\u2066')}${num(p * 14.504, 0)} psi${L('', '', '\u2069')})`;
        const top = 360 * Math.sqrt(7);
        $('fm-kbars').innerHTML = K.map(([us, si]) => {
            const q = si * Math.sqrt(p);
            return `<div><span>K${num(us)} <small>K${si}</small></span><i style="width:${q / top * 100}%"></i><span>${num(q, 0)} ${L('L/min', 'L/min', 'لتر/د')} <small dir="ltr">${num(q / 3.785, 0)} gpm</small></span></div>`;
        }).join('');
    };
    $('fm-p').addEventListener('input', flow);
    flow();

    // [largest area m², largest distance m, smallest distance m]
    const rules = { n0: [20.9, 4.572, 1.829], n1: [12.08, 4.572, 1.829], n2: [9.29, 3.658, 1.829], e0: [21, 4.6, 2], e1: [12, 4, 2], e2: [9, 3.7, 2] };
    const plan = () => {
        const [l, w] = ['fm-l', 'fm-w'].map((id) => +$(id).value);
        const [nx, ny] = ['fm-nx', 'fm-ny'].map((id) => Math.round(+$(id).value));
        if (!(l >= 2 && l <= 60 && w >= 2 && w <= 60 && nx >= 1 && nx <= 30 && ny >= 1 && ny <= 30)) {
            $('fm-plan').innerHTML = '';
            $('fm-res').textContent = L('Entrez des dimensions de 2 à 60 m et 1 à 30 têtes par côté.', 'Enter dimensions from 2 to 60 m and 1 to 30 heads per side.', 'أدخلوا أبعادا من 2 إلى 60 م ومن 1 إلى 30 مرشا في كل جهة.');
            return;
        }
        const [area, far, near] = rules[$('fm-r').value], a = l / nx, b = w / ny, e = 1e-6;
        const gaps = [nx > 1 ? a : Infinity, ny > 1 ? b : Infinity];
        const size = num(a * b), sizeMax = num(area), wide = num(Math.max(a, b), 2), wideMax = num(far, 2), close = num(Math.min(...gaps), 2), closeMin = num(near, 2);
        const checks = [
            [a * b <= area + e, L(`Surface par tête : ${size} m² pour ${sizeMax} m² au plus`, `Area per head: ${size} m², at most ${sizeMax} m²`, `المساحة لكل مرش: ${size} م² والحد الأقصى ${sizeMax} م²`)],
            [Math.max(a, b) <= far + e, L(`Plus grande distance : ${wide} m pour ${wideMax} m au plus`, `Largest distance: ${wide} m, at most ${wideMax} m`, `أكبر مسافة: ${wide} م والحد الأقصى ${wideMax} م`)],
            [Math.min(...gaps) >= near - e, nx * ny > 1 ? L(`Plus petite distance : ${close} m pour ${closeMin} m au moins`, `Smallest distance: ${close} m, at least ${closeMin} m`, `أصغر مسافة: ${close} م والحد الأدنى ${closeMin} م`) : L('Une seule tête : pas de voisine à contrôler', 'A single head: no neighbour to check', 'مرش واحد: لا يوجد مرش مجاور للتحقق')]
        ];
        const good = checks.every(([ok]) => ok), total = nx * ny;
        let cells = '';
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) cells += `<rect x="${i * a}" y="${j * b}" width="${a}" height="${b}"${good ? '' : ' class="bad"'}/><circle cx="${(i + .5) * a}" cy="${(j + .5) * b}" r="${Math.min(.28, a / 5, b / 5)}"/>`;
        $('fm-plan').innerHTML = `<svg viewBox="-0.1 -0.1 ${l + .2} ${w + .2}" style="max-height:380px" role="img" aria-label="${L(`Plan : ${nx} têtes sur ${ny}`, `Plan: ${nx} by ${ny} heads`, `مخطط: ${nx} × ${ny} مرشات`)}">${cells}</svg>`;
        $('fm-res').innerHTML = `<strong>${L(`${total} têtes.`, `Heads: ${total}.`, `عدد المرشات: ${total}.`)} ${good ? L('Les distances sont respectées.', 'The distances are respected.', 'المسافات سليمة.') : L('La grille est à revoir.', 'The grid needs changing.', 'يجب تعديل التوزيع.')}</strong><ul>${checks.map(([ok, text]) => `<li><span class="${ok ? 'ok' : 'no'}">${ok ? L('Conforme', 'Compliant', 'مطابق') : L('Non conforme', 'Not compliant', 'غير مطابق')}</span> · ${text}</li>`).join('')}</ul>`;
    };
    $('fm-s').addEventListener('input', plan);
    for (const id of ['fm-k', 'fm-s']) $(id).addEventListener('submit', (event) => event.preventDefault());
    plan();

    const quiz = L([
        ['Deux têtes standard sont à 1,2 m l’une de l’autre. Quel est le risque ?', ['La première peut refroidir la seconde et l’empêcher de s’ouvrir', 'Une zone sèche apparaît entre elles', 'Aucun, plus il y a d’eau mieux c’est'], 0, 'Sous 1,8 m (NFPA 13) ou 2 m (EN 12845), il faut un écran entre les deux.'],
        ['Quel est l’équivalent métrique de K8,0 ?', ['K80', 'K115', 'K160'], 1, '8,0 × 14,4 = 115. Le K80 métrique correspond au K5,6 impérial.'],
        ['Quelle tête poser d’abord sur un réseau sous air, dans un parking non chauffé ?', ['Un pendant ordinaire', 'Un debout', 'Un pendant encastré'], 1, 'L’eau du dernier essai s’écoule du raccord. Un pendant ordinaire la garderait, puis gèlerait.'],
        ['On veut deux fois plus de débit avec la même tête. La pression doit être multipliée par :', ['1,4', '2', '4'], 2, 'Q = K × √P : doubler Q demande 2² = 4 fois la pression.'],
        ['Risque ordinaire NFPA 13, grille de 4,5 × 4,5 m. Est-ce conforme ?', ['Oui, 4,5 m est sous la limite de 4,6 m', 'Non, la surface par tête est trop grande'], 1, '4,5 × 4,5 = 20,3 m², pour 12,1 m² au plus. Distance et surface se contrôlent toujours ensemble.']
    ], [
        ['Two standard heads are 1.2 m apart. What is the risk?', ['The first may cool the second and stop it from opening', 'A dry area appears between them', 'None, the more water the better'], 0, 'Below 1.8 m (NFPA 13) or 2 m (EN 12845), a baffle is needed between the two.'],
        ['What is the metric equivalent of K8.0?', ['K80', 'K115', 'K160'], 1, '8.0 × 14.4 = 115. Metric K80 matches imperial K5.6.'],
        ['Which head comes first on a dry pipe system in an unheated car park?', ['An ordinary pendent', 'An upright', 'A recessed pendent'], 1, 'The water of the last test drains from the fitting. An ordinary pendent would keep it, then freeze.'],
        ['You want twice the flow from the same head. The pressure must be multiplied by:', ['1.4', '2', '4'], 2, 'Q = K × √P: doubling Q takes 2² = 4 times the pressure.'],
        ['NFPA 13 ordinary hazard, 4.5 × 4.5 m grid. Is it compliant?', ['Yes, 4.5 m is under the 4.6 m limit', 'No, the area per head is too large'], 1, '4.5 × 4.5 = 20.3 m², for 12.1 m² at most. Always check distance and area together.']
    ], [
        ['مرشان قياسيان تفصل بينهما 1.2 م. ما الخطر؟', ['قد يبرد الأول الثاني ويمنعه من الانفتاح', 'تظهر منطقة جافة بينهما', 'لا خطر، فزيادة الماء أفضل دائما'], 0, 'تحت 1.8 م (NFPA 13) أو 2 م (EN 12845) يجب وضع حاجز بينهما.'],
        ['ما المقابل المتري لمعامل K8.0؟', ['K80', 'K115', 'K160'], 1, 'نضرب 8.0 في 14.4 فنحصل على 115. أما K80 المتري فيقابل K5.6 الإمبراطوري.'],
        ['أي مرش نختار أولا لشبكة جافة في موقف سيارات غير مدفأ؟', ['معلق عادي', 'قائم', 'معلق غاطس'], 1, 'ينصرف ماء آخر اختبار من الوصلة. أما المعلق العادي فيحتفظ به ثم يتجمد.'],
        ['نريد ضعف التدفق من المرش نفسه. يجب ضرب الضغط في:', ['1.4', '2', '4'], 2, 'التدفق يتبع الجذر التربيعي للضغط: مضاعفة التدفق تتطلب أربعة أضعاف الضغط.'],
        ['خطر عادي حسب NFPA 13 وشبكة 4.5 × 4.5 م. هل هي مطابقة؟', ['نعم، 4.5 م أقل من الحد 4.6 م', 'لا، المساحة لكل مرش كبيرة جدا'], 1, 'المساحة 20.3 م² والحد الأقصى 12.1 م². تحققوا دائما من المسافة والمساحة معا.']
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
