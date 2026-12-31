(() => {
    'use strict';

    const ARABIC_DIACRITICS = /[\\u064B-\\u065F\\u0670\\u06D6-\\u06ED]/g;

    function normalize(value = '') {
        return String(value)
            .toLocaleLowerCase('ar')
            .normalize('NFKD')
            .replace(ARABIC_DIACRITICS, '')
            .replace(/[إأآٱ]/g, 'ا')
            .replace(/ى/g, 'ي')
            .replace(/ة/g, 'ه')
            .replace(/ؤ/g, 'و')
            .replace(/ئ/g, 'ي')
            .trim();
    }

    function searchableText(item, type) {
        if (type === 'procedure') {
            return [
                item.title,
                item.description,
                item.sourceName,
                item.availabilityStatus,
                ...(item.steps || [])
            ].join(' ');
        }
        return [item.name, item.description, ...(item.keywords || [])].join(' ');
    }

    function escapeHtml(value = '') {
        return String(value)
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;')
            .replaceAll("'", '&#039;');
    }

    function renderSearchResults(container, results, query) {
        container.classList.remove('hidden');

        if (!results.length) {
            container.innerHTML = `<div class="search-item search-empty">لا توجد منصات أو أدوات مطابقة لـ «${escapeHtml(query)}»</div>`;
            return;
        }

        const groups = [
            { type: 'procedure', label: 'منصات وخدمات رقمية', items: results.filter(result => result.type === 'procedure') },
            { type: 'tool', label: 'أدوات مساعدة', items: results.filter(result => result.type === 'tool') }
        ].filter(group => group.items.length);

        container.innerHTML = groups.map(group => `
            <div class="search-group" data-result-type="${group.type}">
                <h3 class="search-group-title">${group.label}</h3>
                ${group.items.map(({ item, type }) => {
                    const title = type === 'procedure' ? item.title : item.name;
                    const description = type === 'procedure'
                        ? `${item.sourceName} — ${item.description}`
                        : item.description;
                    const url = type === 'procedure' ? item.sourceUrl : resolveUrl(item.url);
                    return `<a href="${escapeHtml(url)}" class="search-item" target="${type === 'procedure' ? '_blank' : '_self'}" rel="${type === 'procedure' ? 'noopener noreferrer' : ''}">
                        <span class="search-icon" aria-hidden="true">${item.icon || '<i class="fa-solid fa-link"></i>'}</span>
                        <span class="search-item-content">
                            <strong>${escapeHtml(title)}</strong>
                            <span>${escapeHtml(description.substring(0, 120))}${description.length > 120 ? '…' : ''}</span>
                        </span>
                        <span class="search-item-arrow" aria-hidden="true">←</span>
                    </a>`;
                }).join('')}
            </div>
        `).join('');
    }

    window.initSearch = function (toolsData = [], proceduresData = []) {
        const searchInput = document.getElementById('main-search');
        const searchResults = document.getElementById('search-results');
        if (!searchInput || !searchResults || searchInput.dataset.searchInitialized === 'true') return;

        searchInput.dataset.searchInitialized = 'true';
        const tools = Array.isArray(toolsData) ? toolsData : [];
        const procedures = Array.isArray(proceduresData) ? proceduresData : [];
        const index = [
            ...procedures.map(item => ({ item, type: 'procedure', text: normalize(searchableText(item, 'procedure')) })),
            ...tools.map(item => ({ item, type: 'tool', text: normalize(searchableText(item, 'tool')) }))
        ];

        // Render the panel at document level so ancestor overflow and stacking
        // contexts (hero isolation, transforms, sticky headers) cannot clip it.
        document.body.appendChild(searchResults);

        function positionResults() {
            if (searchResults.classList.contains('hidden')) return;
            const rect = searchInput.getBoundingClientRect();
            const viewportHeight = window.visualViewport?.height || window.innerHeight;
            const viewportWidth = window.visualViewport?.width || window.innerWidth;
            const margin = 8;
            const top = Math.min(rect.bottom + 6, viewportHeight - margin);
            const availableBelow = Math.max(120, viewportHeight - top - margin);
            searchResults.style.top = `${top}px`;
            searchResults.style.left = `${Math.max(margin, Math.min(rect.left, viewportWidth - rect.width - margin))}px`;
            searchResults.style.width = `${Math.min(rect.width, viewportWidth - margin * 2)}px`;
            searchResults.style.maxHeight = `${Math.min(520, availableBelow)}px`;
        }

        function hideResults() {
            searchResults.classList.add('hidden');
            searchInput.setAttribute('aria-expanded', 'false');
        }

        function search(value) {
            const query = normalize(value);
            if (!query) {
                searchResults.classList.add('hidden');
                searchResults.innerHTML = '';
                searchInput.setAttribute('aria-expanded', 'false');
                return;
            }
            const results = index
                .filter(entry => entry.text.includes(query))
                .slice(0, 12);
            renderSearchResults(searchResults, results, value.trim());
            searchInput.setAttribute('aria-expanded', 'true');
            positionResults();
        }

        searchInput.setAttribute('aria-haspopup', 'listbox');
        searchInput.setAttribute('aria-expanded', 'false');
        searchInput.addEventListener('input', event => search(event.target.value));
        searchInput.addEventListener('focus', () => {
            if (searchInput.value.trim()) search(searchInput.value);
        });
        searchInput.addEventListener('blur', () => {
            window.setTimeout(hideResults, 180);
        });

        // Keep the overlay aligned while the document or mobile visual viewport moves.
        window.addEventListener('scroll', positionResults, { passive: true, capture: true });
        window.addEventListener('resize', positionResults, { passive: true });
        window.visualViewport?.addEventListener('resize', positionResults, { passive: true });
        window.visualViewport?.addEventListener('scroll', positionResults, { passive: true });

        document.addEventListener('pointerdown', event => {
            if (event.target === searchInput || searchResults.contains(event.target)) return;
            hideResults();
        });
    };
})();
