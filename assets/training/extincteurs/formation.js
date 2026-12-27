// Interactive parts of the extinguisher course: agent by fire class, minimum number, quiz.
{
    const $ = (id) => document.getElementById(id);
    // every text is given in French, English and Arabic; the page language picks one
    const L = (...texts) => texts[Math.max(0, ['fr', 'en', 'ar'].indexOf(document.documentElement.lang.slice(0, 2)))];
    const num = (value, digits = 1) => value.toLocaleString(L('fr-FR', 'en-GB', 'en-GB'), { minimumFractionDigits: digits, maximumFractionDigits: digits });
    // g suited, w limited, n unsuited, x dangerous; one letter for each class A B C D F (INRS ED 6054)
    const agents = [
        [L('Eau pulvérisée', 'Water spray', 'ماء بالرذاذ'), 'gwnxx'],
        [L('Eau avec additif', 'Water with additive', 'ماء مع مادة مضافة'), 'ggnxw'],
        [L('Mousse', 'Foam', 'رغوة'), 'wgnxw'],
        [L('Poudre BC', 'BC powder', 'مسحوق BC'), 'nggnx'],
        [L('Poudre ABC', 'ABC powder', 'مسحوق ABC'), 'gggnx'],
        [L('Poudre spéciale métaux', 'Special powder for metals', 'مسحوق خاص بالمعادن'), 'nnngn'],
        ['CO₂', 'ngnnx']
    ];
    const words = { g: L('Adapté', 'Suitable', 'مناسب'), w: L('Limité', 'Limited', 'محدود'), n: L('Inadapté', 'Unsuitable', 'غير مناسب'), x: L('Dangereux', 'Dangerous', 'خطير') };
    const notes = L(
        ['Mouillez à cœur, puis surveillez les braises.', 'N’approchez pas trop : le jet peut projeter le liquide en feu.', 'Coupez d’abord l’arrivée de gaz.', 'La poudre se choisit pour chaque métal. Demandez l’avis du fournisseur du métal.', 'Prenez un appareil marqué F par le fabricant. Jamais d’eau pure : la vapeur projette l’huile enflammée.'],
        ['Wet it right through, then watch the embers.', 'Do not get too close: the jet can throw the burning liquid.', 'Close the gas supply first.', 'The powder is chosen for each metal. Ask the metal supplier for advice.', 'Take a unit marked F by the manufacturer. Never plain water: the steam throws the burning oil.'],
        ['بللوا المادة حتى العمق ثم راقبوا الجمر.', 'لا تقتربوا كثيرا: قد يقذف الرذاذ السائل المشتعل.', 'أغلقوا مصدر الغاز أولا.', 'يختار المسحوق حسب كل معدن. اطلبوا رأي مورد المعدن.', 'خذوا جهازا يحمل علامة F من الصانع. لا تستعملوا الماء وحده أبدا: فالبخار يقذف الزيت المشتعل.']
    );
    const choose = () => {
        const i = +$('fx-fire').value;
        const rows = agents.map(([name, marks]) => [name, marks[i]]).sort((a, b) => 'gwnx'.indexOf(a[1]) - 'gwnx'.indexOf(b[1]));
        $('fx-out').innerHTML = rows.map(([name, mark]) => `<div><span>${name}</span><b class="${mark}">${words[mark]}</b></div>`).join('') + `<p>${notes[i]}</p>`;
    };
    $('fx-fire').addEventListener('change', choose);
    choose();
    const count = () => {
        const area = +$('fx-s').value, levels = Math.round(+$('fx-n').value);
        if (!(area > 0 && levels > 0)) { $('fx-total').textContent = L('Entrez une surface et un nombre de niveaux.', 'Enter an area and a number of levels.', 'أدخلوا المساحة وعدد الطوابق.'); return; }
        const each = Math.ceil(area / 200), total = each * levels;
        $('fx-total').textContent = L(`${each} par niveau, soit ${total} au total, plus les appareils pour les risques particuliers.`, `${each} per level, ${total} in total, plus the units for special hazards.`, `لكل طابق: ${each}، والمجموع: ${total}، إضافة إلى أجهزة الأخطار الخاصة.`);
    };
    $('fx-count').addEventListener('input', count);
    for (const id of ['fx-form', 'fx-count']) $(id).addEventListener('submit', (event) => event.preventDefault());
    count();
    const quiz = L([
        ['Une friteuse prend feu. Que faut-il éviter à tout prix ?', ['Couper l’énergie', 'Jeter de l’eau', 'Prendre un extincteur marqué F'], 1, 'L’eau se vaporise d’un coup et projette l’huile enflammée.'],
        ['Pourquoi le CO₂ n’arrête-t-il pas un feu de batterie lithium-ion ?', ['Il est trop froid', 'La cellule libère son propre oxygène et reste chaude', 'Il conduit l’électricité'], 1, 'Il faut refroidir. Étouffer ne suffit pas.'],
        ['Une pile au lithium métal non rechargeable relève de quelle classe ?', ['L', 'B', 'D'], 2, 'La classe L vise le lithium-ion. Le lithium métal reste en D, où l’eau est dangereuse.'],
        ['Un plan américain indique « Class C ». Quel est le risque ?', ['Un gaz', 'Un équipement électrique', 'Une huile de cuisson'], 1, 'En Europe, C désigne les gaz. Écrivez toujours le nom du risque.'],
        ['Une fuite de propane brûle et la vanne est inaccessible. Que faire ?', ['Éteindre vite à la poudre', 'Laisser brûler, éloigner les personnes, alerter'], 1, 'Éteindre sans couper laisse un nuage de gaz qui peut exploser.']
    ], [
        ['A fryer catches fire. What must you avoid at all costs?', ['Cutting the power', 'Throwing water', 'Taking an extinguisher marked F'], 1, 'The water turns to steam at once and throws the burning oil.'],
        ['Why does CO₂ not stop a lithium-ion battery fire?', ['It is too cold', 'The cell releases its own oxygen and stays hot', 'It conducts electricity'], 1, 'You have to cool it. Smothering is not enough.'],
        ['Which class does a non-rechargeable lithium metal battery belong to?', ['L', 'B', 'D'], 2, 'Class L is for lithium-ion. Lithium metal stays in D, where water is dangerous.'],
        ['An American drawing says “Class C”. What is the hazard?', ['A gas', 'Electrical equipment', 'Cooking oil'], 1, 'In Europe, C means gases. Always write the name of the hazard.'],
        ['A propane leak is burning and the valve is out of reach. What do you do?', ['Put it out quickly with powder', 'Let it burn, move people away, raise the alarm'], 1, 'Putting it out without closing the supply leaves a gas cloud that can explode.']
    ], [
        ['اشتعلت مقلاة زيت. ما الذي يجب تجنبه تماما؟', ['قطع الطاقة', 'رمي الماء', 'استعمال طفاية تحمل علامة F'], 1, 'يتبخر الماء دفعة واحدة ويقذف الزيت المشتعل.'],
        ['لماذا لا يوقف CO₂ حريق بطارية ليثيوم أيون؟', ['لأنه شديد البرودة', 'لأن الخلية تطلق أكسجينها وتبقى ساخنة', 'لأنه يوصل الكهرباء'], 1, 'يجب التبريد. خنق النار لا يكفي.'],
        ['إلى أي فئة تنتمي بطارية معدن الليثيوم غير القابلة للشحن؟', ['L', 'B', 'D'], 2, 'الفئة L لليثيوم أيون. أما معدن الليثيوم فيبقى في الفئة D حيث يكون الماء خطيرا.'],
        ['مخطط أمريكي يذكر Class C. ما الخطر؟', ['غاز', 'معدات كهربائية', 'زيت طبخ'], 1, 'في أوروبا يعني C الغازات. اكتبوا دائما اسم الخطر.'],
        ['تسرب بروبان يحترق ولا يمكن الوصول إلى الصمام. ماذا نفعل؟', ['نطفئ بسرعة بالمسحوق', 'نتركه يحترق ونبعد الأشخاص ونطلق الإنذار'], 1, 'الإطفاء دون إغلاق المصدر يترك سحابة غاز قد تنفجر.']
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
