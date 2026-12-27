// Interactive parts of the detector course: choice by situation, spark distance, quiz.
{
    const $ = (id) => document.getElementById(id);
    // every text is given in French, English and Arabic; the page language picks one
    const L = (...texts) => texts[Math.max(0, ['fr', 'en', 'ar'].indexOf(document.documentElement.lang.slice(0, 2)))];
    const num = (value, digits = 1) => value.toLocaleString(L('fr-FR', 'en-GB', 'en-GB'), { minimumFractionDigits: digits, maximumFractionDigits: digits });
    const cases = L([
        ['Bac d’hydrocarbure à toit flottant', 'Câble thermosensible ou fibre sur le joint', 'Flamme infrarouge multi-bandes autour du bac, gaz dans la cuvette', 'La fumée, vite dispersée dehors'],
        ['Unité avec hydrogène', 'Flamme UV ou à bande H₂O, gaz catalytique en hauteur', 'Acoustique si la pression dépasse environ 2 bar', 'L’infrarouge réglé sur le CO₂ ou les hydrocarbures'],
        ['Salle informatique ou de contrôle', 'Fumée par aspiration, classe A', 'Optique ponctuel en confirmation', 'La chaleur seule, trop tardive'],
        ['Entrepôt de grande hauteur', 'Aspiration ou barrière linéaire', 'Des détecteurs à des niveaux intermédiaires', 'Les ponctuels de fumée au-delà de 10,5 m'],
        ['Chemins de câbles et tunnels', 'Câble thermosensible ou fibre optique', 'Aspiration si l’on veut voir la fumée très tôt', 'Un seuil fixé trop près de la température de service'],
        ['Transport pneumatique de poussières', 'Capteur d’étincelles et extinction rapide', 'Protection du filtre et du silo contre l’explosion', 'La fumée et la chaleur ponctuelles, trop lentes'],
        ['Stockage de GPL', 'Gaz infrarouge, ponctuel ou barrière, près du sol', 'Flamme infrarouge multi-bandes, acoustique sur les parties sous pression', 'Un détecteur de gaz placé seulement en hauteur'],
        ['Déchets ou biomasse en tas', 'Caméra thermique en surface', 'Sondes de température au cœur du tas', 'La caméra seule, qui ne voit pas le cœur']
    ], [
        ['Floating roof hydrocarbon tank', 'Heat-sensing cable or fibre on the seal', 'Multi-band infrared flame detectors around the tank, gas detectors in the bund', 'Smoke, quickly dispersed outdoors'],
        ['Unit with hydrogen', 'UV or H₂O-band flame detection, catalytic gas detection high up', 'Acoustic, if the pressure is above about 2 bar', 'Infrared tuned to CO₂ or hydrocarbons'],
        ['Computer or control room', 'Aspirating smoke detection, class A', 'Optical point detectors as confirmation', 'Heat alone, too late'],
        ['High-bay warehouse', 'Aspiration or beam detectors', 'Detectors at intermediate levels', 'Point smoke detectors above 10.5 m'],
        ['Cable trays and tunnels', 'Heat-sensing cable or optical fibre', 'Aspiration, to see the smoke very early', 'A threshold set too close to the service temperature'],
        ['Pneumatic dust conveying', 'Spark detector and fast extinguishing', 'Explosion protection for the filter and the silo', 'Point smoke and heat detectors, too slow'],
        ['LPG storage', 'Infrared gas detection, point or beam, near the ground', 'Multi-band infrared flame detection, acoustic on the pressurised parts', 'A gas detector placed only high up'],
        ['Waste or biomass in piles', 'Thermal camera on the surface', 'Temperature probes in the heart of the pile', 'The camera alone, which cannot see the heart']
    ], [
        ['خزان هيدروكربونات بسقف عائم', 'كابل حساس للحرارة أو ألياف على مانع التسرب', 'كواشف لهب تحت حمراء متعددة النطاقات حول الخزان وكواشف غاز في حوض الاحتواء', 'الدخان، لأنه يتبدد بسرعة في الخارج'],
        ['وحدة فيها هيدروجين', 'كاشف لهب UV أو بنطاق H₂O، وكاشف غاز حفزي في الأعلى', 'كاشف صوتي إذا تجاوز الضغط نحو 2 بار', 'كاشف تحت أحمر مضبوط على CO₂ أو الهيدروكربونات'],
        ['غرفة حواسيب أو غرفة تحكم', 'كشف الدخان بالشفط، الفئة A', 'كاشف ضوئي نقطي للتأكيد', 'الحرارة وحدها، لأنها متأخرة جدا'],
        ['مستودع مرتفع', 'الشفط أو كاشف خطي بالشعاع', 'كواشف على مستويات متوسطة', 'كواشف الدخان النقطية فوق 10.5 م'],
        ['حوامل الكابلات والأنفاق', 'كابل حساس للحرارة أو ألياف ضوئية', 'الشفط لرؤية الدخان مبكرا جدا', 'حد إنذار قريب جدا من حرارة التشغيل'],
        ['نقل الغبار بالهواء', 'كاشف شرر مع إطفاء سريع', 'حماية المرشح والصومعة من الانفجار', 'كواشف الدخان والحرارة النقطية، لأنها بطيئة جدا'],
        ['تخزين غاز البترول المسال', 'كاشف غاز تحت أحمر نقطي أو خطي قرب الأرض', 'كاشف لهب تحت أحمر متعدد النطاقات، وكاشف صوتي عند الأجزاء المضغوطة', 'كاشف غاز موضوع في الأعلى فقط'],
        ['أكوام نفايات أو كتلة حيوية', 'كاميرا حرارية للسطح', 'مجسات حرارة في قلب الكومة', 'الكاميرا وحدها، لأنها لا ترى قلب الكومة']
    ]);
    $('fd-case').innerHTML = cases.map(([name], i) => `<option value="${i}">${name}</option>`).join('');
    const choose = () => {
        const [, first, more, avoid] = cases[+$('fd-case').value];
        $('fd-out').innerHTML = `<p><strong class="g">${L('D’abord :', 'First:', 'أولا:')}</strong> ${first}.</p><p><strong>${L('En complément :', 'In addition:', 'إضافة إلى ذلك:')}</strong> ${more}.</p><p><strong class="x">${L('Ne comptez pas sur :', 'Do not rely on:', 'لا تعتمدوا على:')}</strong> ${avoid}.</p>`;
    };
    $('fd-case').addEventListener('change', choose);
    choose();
    const spark = () => {
        const [v, t, m] = ['fd-v', 'fd-t', 'fd-m'].map((id) => +$(id).value);
        const d = v * t / 1000, far = num(d * (1 + m / 100)), run = num(d), time = num(t, 0);
        $('fd-dist').innerHTML = v > 0 && t > 0 && m >= 0
            ? `<p class="fx-big">${L(`${far} m au moins`, `At least ${far} m`, `${far} م على الأقل`)}</p><p>${L(`L’étincelle parcourt ${run} m pendant ${time} ms.`, `The spark travels ${run} m in ${time} ms.`, `تقطع الشرارة ${run} م خلال ${time} ملي ثانية.`)}</p>`
            : L('Entrez une vitesse, un temps et une marge.', 'Enter a speed, a time and a margin.', 'أدخلوا السرعة والزمن والهامش.');
    };
    $('fd-spark').addEventListener('input', spark);
    for (const id of ['fd-form', 'fd-spark']) $(id).addEventListener('submit', (event) => event.preventDefault());
    spark();
    const quiz = L([
        ['Quel détecteur risque de ne pas voir une flamme d’hydrogène ?', ['UV', 'Infrarouge réglé sur le CO₂', 'Infrarouge à bande H₂O'], 1, 'La flamme d’hydrogène ne produit pas de CO₂.'],
        ['Un détecteur par aspiration a 40 trous équilibrés. La fumée n’entre que par un seul. Que se passe-t-il ?', ['Elle est diluée environ 40 fois', 'Rien ne change', 'Le débit double'], 0, 'C’est pourquoi on calcule la sensibilité par trou.'],
        ['Des silicones sont présents dans l’atelier. Quel capteur de gaz est menacé ?', ['L’infrarouge', 'Le catalytique'], 1, 'Les silicones empoisonnent la perle. Le capteur semble normal mais ne voit plus le gaz.'],
        ['L’air va à 30 m/s et le système répond en 300 ms. Distance minimale, sans marge ?', ['0,9 m', '9 m', '90 m'], 1, '30 × 0,3 = 9 m. On ajoute ensuite une marge.'],
        ['Une fuite de propane liquide presque sans pression. Que donne un détecteur acoustique ?', ['Il la voit très bien', 'Il peut ne pas l’entendre'], 1, 'Il lui faut une fuite de gaz sous environ 2 bar ou plus.']
    ], [
        ['Which detector may miss a hydrogen flame?', ['UV', 'Infrared tuned to CO₂', 'Infrared with an H₂O band'], 1, 'A hydrogen flame produces no CO₂.'],
        ['An aspirating detector has 40 balanced holes. Smoke enters through only one. What happens?', ['It is diluted about 40 times', 'Nothing changes', 'The flow doubles'], 0, 'That is why the sensitivity is calculated per hole.'],
        ['Silicones are present in the workshop. Which gas sensor is at risk?', ['Infrared', 'Catalytic'], 1, 'Silicones poison the bead. The sensor looks normal but no longer sees the gas.'],
        ['The air moves at 30 m/s and the system responds in 300 ms. Minimum distance, without margin?', ['0.9 m', '9 m', '90 m'], 1, '30 × 0.3 = 9 m. A margin is then added.'],
        ['A liquid propane leak with almost no pressure. What does an acoustic detector do?', ['It sees it very well', 'It may not hear it'], 1, 'It needs a gas leak at about 2 bar or more.']
    ], [
        ['أي كاشف قد لا يرى لهب الهيدروجين؟', ['UV', 'تحت أحمر مضبوط على CO₂', 'تحت أحمر بنطاق H₂O'], 1, 'لهب الهيدروجين لا ينتج CO₂.'],
        ['كاشف بالشفط فيه 40 ثقبا متوازنا ويدخل الدخان من ثقب واحد فقط. ماذا يحدث؟', ['يتخفف نحو 40 مرة', 'لا يتغير شيء', 'يتضاعف التدفق'], 0, 'لذلك نحسب الحساسية لكل ثقب.'],
        ['توجد سيليكونات في الورشة. أي حساس غاز معرض للخطر؟', ['تحت الأحمر', 'الحفزي'], 1, 'السيليكونات تفسد الحبة. يبدو الحساس سليما لكنه لا يرى الغاز.'],
        ['سرعة الهواء 30 م/ث ويستجيب النظام خلال 300 ملي ثانية. ما المسافة الدنيا دون هامش؟', ['0.9 م', '9 م', '90 م'], 1, 'نضرب 30 في 0.3 فنحصل على 9 م. ثم نضيف هامشا.'],
        ['تسرب بروبان سائل دون ضغط تقريبا. ماذا يفعل الكاشف الصوتي؟', ['يكشفه بسهولة', 'قد لا يسمعه'], 1, 'يحتاج إلى تسرب غاز بضغط نحو 2 بار أو أكثر.']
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
