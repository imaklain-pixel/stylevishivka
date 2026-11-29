/* ============================================================
   calculator.js — предварительный калькулятор машинной вышивки
   ============================================================ */
document.addEventListener('DOMContentLoaded', function () {
    'use strict';
    const $ = id => document.getElementById(id);
    const tariff = 17;
    const firstOrderDiscount = 0.20;
    const minimumOrder = 1000;
    let mode = 'exact';

    const exactBtn = $('calcModeExactBtn');
    const approxBtn = $('calcModeApproxBtn');
    const exactField = $('calcExactField');
    const approxFields = $('calcApproxFields');
    const approxHeightField = $('calcApproxHeightField');
    const fillField = $('calcFillField');

    function setMode(nextMode) {
        mode = nextMode;
        const exact = mode === 'exact';
        exactBtn.classList.toggle('active', exact);
        approxBtn.classList.toggle('active', !exact);
        exactBtn.setAttribute('aria-pressed', String(exact));
        approxBtn.setAttribute('aria-pressed', String(!exact));
        exactField.hidden = !exact;
        approxFields.hidden = exact;
        approxHeightField.hidden = exact;
        fillField.hidden = exact;
        calculatePrice();
    }

    exactBtn.addEventListener('click', () => setMode('exact'));
    approxBtn.addEventListener('click', () => setMode('approx'));

    function numberValue(id, fallback = 0) {
        const value = Number($(id).value);
        return Number.isFinite(value) && value >= 0 ? value : fallback;
    }
    function money(value) {
        return Math.round(value).toLocaleString('ru-RU') + ' ₽';
    }
    function safeText(value) {
        return String(value).replace(/[&<>"]/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[char]));
    }

    function calculatePrice() {
        const product = $('calcProduct').value;
        const quantity = Math.max(1, Math.floor(numberValue('calcQuantity', 1)));
        $('calcQuantity').value = quantity;
        const designSelect = $('calcDesign');
        const designCost = numberValue('calcDesign', 800);
        const designLabel = designSelect.selectedOptions[0].dataset.label || designSelect.selectedOptions[0].textContent;
        let stitchesPerUnit = 0;
        let methodText = '';

        if (mode === 'exact') {
            stitchesPerUnit = Math.round(numberValue('calcStitches', 0));
            methodText = 'По точному количеству стежков';
        } else {
            const width = numberValue('calcWidth', 0);
            const height = numberValue('calcHeight', 0);
            const fill = numberValue('calcFill', 70);
            // Оценка: площадь в см² × коэффициент заполнения × 100 стежков.
            stitchesPerUnit = Math.round(width * height * (fill / 100) * 100);
            methodText = 'Оценка по размерам ' + width + ' × ' + height + ' см, заполнение ' + fill + '%';
        }

        const embroideryTotal = (stitchesPerUnit / 1000) * tariff * quantity;
        const beforeDiscount = Math.max(minimumOrder, embroideryTotal + designCost);
        const calculatedDiscount = beforeDiscount * firstOrderDiscount;
        const total = Math.round((beforeDiscount - calculatedDiscount) / 10) * 10;
        const discountAmount = beforeDiscount - total;

        $('calcResultPrice').textContent = money(total);
        $('calcResultStitches').textContent = stitchesPerUnit.toLocaleString('ru-RU') + (mode === 'approx' ? ' (примерно)' : '');
        $('calcResultEmbroidery').textContent = money(embroideryTotal);
        $('calcResultDesign').textContent = money(designCost) + ' — ' + designLabel;
        $('calcResultBefore').textContent = money(beforeDiscount);
        $('calcResultDiscount').textContent = '−' + money(discountAmount);
        $('calcResultTotal').textContent = money(total);
        $('calcMinNote').textContent = beforeDiscount === minimumOrder
            ? 'Применена минимальная стоимость заказа 1 000 ₽ до скидки.'
            : 'Минимальная стоимость заказа — 1 000 ₽ до применения скидки.';

        const message = [
            'Здравствуйте! Рассчитал предварительную стоимость вышивки на сайте «Вышивка Стиль».',
            'Изделие: ' + product,
            'Количество: ' + quantity + ' шт.',
            methodText,
            'Стежков на изделие: ' + stitchesPerUnit.toLocaleString('ru-RU') + (mode === 'approx' ? ' (примерно)' : ''),
            'Тариф: 17 ₽ за 1000 стежков',
            'Отрисовка дизайна: ' + designLabel + ' — ' + money(designCost) + ' (один раз)',
            'Стоимость до скидки: ' + money(beforeDiscount),
            'Скидка 20% на первый заказ: ' + money(discountAmount),
            'Предварительная стоимость: ' + money(total),
            'Расчёт предварительный, окончательную цену согласуем после просмотра макета.',
            'https://stylevishivka.ru/calculator.html'
        ].join('\n');

        const encodedMessage = encodeURIComponent(message);
        $('calcShareWhatsApp').href = 'https://wa.me/79014030785?text=' + encodedMessage;
        $('calcShareTelegram').href = 'https://t.me/vishivkastyle?text=' + encodedMessage;
        $('calcShareMax').href = 'https://max.ru/u/f9LHodD0cOKsi7zmR9kcsDnLlU6m4bi_GS9SKMgE-rLGQtfIxcBO5mnoQBs';
        $('calcShareMax').onclick = async function () {
            const status = $('calcCopyStatus');
            try {
                await navigator.clipboard.writeText(message);
                status.textContent = 'Текст расчёта скопирован. В чате MAX вставьте его и нажмите «Отправить».';
            } catch (error) {
                status.textContent = 'Открылся ваш чат MAX. Скопируйте расчёт кнопкой «Скопировать текст», затем вставьте и отправьте.';
            }
        };
        $('calcCopyMessage').onclick = async function () {
            const status = $('calcCopyStatus');
            try {
                await navigator.clipboard.writeText(message);
                status.textContent = 'Текст расчёта скопирован.';
            } catch (error) {
                status.textContent = 'Не удалось автоматически скопировать. Откройте мессенджер — текст там подготовлен.';
            }
        };
    }

    ['calcProduct','calcQuantity','calcStitches','calcWidth','calcHeight','calcFill','calcDesign'].forEach(id => {
        $(id).addEventListener('input', calculatePrice);
        $(id).addEventListener('change', calculatePrice);
    });
    calculatePrice();
});