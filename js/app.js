let allPhrases = [];
let filteredPhrases = [];

document.addEventListener('DOMContentLoaded', loadData);

async function loadData() {
    try {
        const [fiRes, ruRes] = await Promise.all([
            fetch('./data/finnish_phrases.json'),
            fetch('./data/russian_phrases.json')
        ]);
        if (!fiRes.ok) throw new Error(`Ошибка загрузки финских данных: ${fiRes.status}`);
        if (!ruRes.ok) throw new Error(`Ошибка загрузки русских данных: ${ruRes.status}`);

        const fiData = await fiRes.json();
        const ruData = await ruRes.json();

        allPhrases = [...fiData, ...ruData];
        filteredPhrases = allPhrases;
        displayPhrases();
        initEventListeners();
    } catch (error) {
        console.error('Ошибка загрузки:', error);
        document.getElementById('phrasesList').innerHTML =
            `<div class="error">Ошибка загрузки данных: ${error.message}</div>`;
    }
}

function initEventListeners() {
    ['languageFilter','strategyFilter','registerFilter','tabooFilter','functionFilter','imageFilter']
        .forEach(id => document.getElementById(id).addEventListener('change', searchPhrases));
    const si = document.getElementById('searchInput');
    si.addEventListener('input', searchPhrases);
    si.addEventListener('keypress', e => { if (e.key === 'Enter') searchPhrases(); });
}

function searchPhrases() {
    const q       = document.getElementById('searchInput').value.toLowerCase().trim();
    const lang    = document.getElementById('languageFilter').value;
    const strategy= document.getElementById('strategyFilter').value;
    const reg     = document.getElementById('registerFilter').value;
    const taboo   = document.getElementById('tabooFilter').value;
    const func    = document.getElementById('functionFilter').value;
    const image   = document.getElementById('imageFilter').value;

    filteredPhrases = allPhrases.filter(p => {
        const matchesSearch = !q || (
            (p.phrase && p.phrase.toLowerCase().includes(q)) ||
            (p.literal_translation && p.literal_translation.toLowerCase().includes(q)) ||
            (p.commentary && p.commentary.toLowerCase().includes(q)) ||
            (p.image_base && p.image_base.toLowerCase().includes(q)) ||
            (p.register && p.register.toLowerCase().includes(q)) ||
            (p.function_tags && p.function_tags.some(t => t.toLowerCase().includes(q)))
        );
        const matchesLang    = lang === 'all' || p.language === lang;
        const matchesStrategy= strategy === 'all' || p.strategy === strategy;
        const matchesReg     = reg === 'all' || p.register === reg;
        const matchesTaboo   = taboo === 'all' || String(p.taboo_level) === taboo;
        const matchesFunc    = func === 'all' || (p.function_tags && p.function_tags.includes(func));
        const matchesImage   = image === 'all' || p.image_base === image;

        return matchesSearch && matchesLang && matchesStrategy && matchesReg && matchesTaboo && matchesFunc && matchesImage;
    });

    displayPhrases();
}

const STRATEGY_LABELS = {
    E: { class: 'bg-primary',   text: 'E — эвфемизм' },
    D: { class: 'bg-danger',    text: 'D — дисфемизм' },
    N: { class: 'bg-secondary', text: 'N — нейтральная' },
    P: { class: 'bg-warning text-dark', text: 'P — пограничная' }
};

function displayPhrases() {
    const list = document.getElementById('phrasesList');
    document.getElementById('resultsCount').textContent = `Найдено фраз: ${filteredPhrases.length}`;

    if (!filteredPhrases.length) {
        list.innerHTML = '<div class="no-results">По вашему запросу ничего не найдено</div>';
        return;
    }

    list.innerHTML = filteredPhrases.map(p => {
        const s = STRATEGY_LABELS[p.strategy] || STRATEGY_LABELS.N;
        return `
        <div class="phrase-card">
            <div class="phrase-header">
                <div class="phrase-text"><strong>${escapeHtml(p.phrase)}</strong></div>
                <span class="language-tag language-${p.language}">
                    ${p.language === 'fi' ? 'Финский' : 'Русский'}
                </span>
            </div>
            <div class="phrase-translation">
                <strong>Буквальный перевод:</strong> ${escapeHtml(p.literal_translation)}
            </div>
            <div class="phrase-details">
                <div class="detail-item">
                    <span class="detail-label">Стратегия:</span>
                    <span class="badge ${s.class}">${s.text}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Регистр:</span> ${escapeHtml(p.register || '—')}
                </div>
                <div class="detail-item">
                    <span class="detail-label">Уровень табу:</span> ${p.taboo_level} / 3
                </div>
                <div class="detail-item">
                    <span class="detail-label">Функция:</span>
                    ${(p.function_tags || []).map(t => `<span class="badge bg-info text-dark me-1">${escapeHtml(t)}</span>`).join('')}
                </div>
                <div class="detail-item">
                    <span class="detail-label">Образная основа:</span> ${escapeHtml(p.image_base || '—')}
                </div>
                ${p.gender_note ? `<div class="detail-item"><span class="detail-label">Гендерная заметка:</span> ${escapeHtml(p.gender_note)}</div>` : ''}
            </div>
            ${p.commentary ? `<div class="commentary"><strong>Комментарий:</strong> ${escapeHtml(p.commentary)}</div>` : ''}
        </div>`;
    }).join('');
}

function escapeHtml(text) {
    if (!text) return '';
    const d = document.createElement('div');
    d.textContent = text;
    return d.innerHTML;
}