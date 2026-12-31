(() => {
    'use strict';

    const ARABIC_DIACRITICS = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
    const STOP_WORDS = new Set(['في', 'من', 'على', 'الى', 'إلى', 'عن', 'مع', 'ما', 'هو', 'هي', 'كيف', 'هل', 'و', 'the', 'a', 'an', 'de', 'du', 'des', 'la', 'le', 'les', 'et']);
    const SYNONYMS = {
        'حساب': ['حاسبة', 'احسب', 'calculator', 'calcul', 'calculation'],
        'حاسبة': ['حساب', 'احسب', 'calculator', 'calculatrice'],
        'راتب': ['أجر', 'اجرة', 'salaire', 'salary', 'paie', 'fiche de paie'],
        'أجر': ['راتب', 'salaire', 'salary', 'paie'],
        'قرض': ['تمويل', 'loan', 'credit', 'crédit', 'prêt'],
        'تمويل': ['قرض', 'loan', 'credit', 'crédit'],
        'تقاعد': ['معاش', 'pension', 'retraite', 'retirement', 'cnr'],
        'retraite': ['تقاعد', 'معاش', 'pension', 'retirement', 'cnr'],
        'معاش': ['تقاعد', 'pension', 'retraite', 'retirement', 'cnr'],
        'cnr': ['تقاعد', 'معاش', 'pension', 'retraite'],
        'بريد': ['بريد الجزائر', 'poste', 'algérie poste', 'algerie poste', 'baridimob', 'baridi mob'],
        'ذهبية': ['البطاقة الذهبية', 'gold card', 'carte edahabia', 'edahabia', 'baridimob'],
        'بطاقة': ['carte', 'card'],
        'جامعة': ['جامعي', 'جامعية', 'université', 'universite', 'university', 'campus'],
        'طالب': ['طلاب', 'طلبة', 'étudiant', 'etudiant', 'student', 'students'],
        'قطار': ['قطارات', 'نقل', 'train', 'trains', 'sntf', 'rail'],
        'sntf': ['قطار', 'قطارات', 'train', 'trains', 'مواقيت'],
        'مواقيت': ['جدول', 'جداول', 'schedule', 'horaires', 'timetable'],
        'فاتورة': ['فواتير', 'تسديد', 'دفع', 'facture', 'factures', 'bill', 'billing'],
        'كهرباء': ['غاز', 'سونلغاز', 'electricité', 'electricite', 'électricité', 'electricity', 'sonelgaz'],
        'ماء': ['مياه', 'water', 'eau'],
        'سيارة': ['مركبة', 'سيارات', 'véhicule', 'vehicule', 'vehicle', 'car', 'automobile'],
        'مركبة': ['سيارة', 'سيارات', 'véhicule', 'vehicle', 'car'],
        'قسيمة': ['قسيمة السيارات', 'vignette', 'car tax', 'vehicle tax'],
        'طابع': ['طابع جبائي', 'تمبر', 'timbre fiscal', 'fiscal stamp'],
        'وثيقة': ['وثائق', 'ملف', 'مستند', 'documents', 'document', 'dossier'],
        'وثائق': ['وثيقة', 'ملف', 'مستندات', 'documents', 'document', 'dossier'],
        'هوية': ['بطاقة التعريف', 'بطاقة الهوية', 'identity card', 'carte identité', 'carte nationale'],
        'تعريف': ['بطاقة التعريف', 'هوية', 'identity', 'identité'],
        'مدرسة': ['تمدرس', 'فضاء الأولياء', 'school', 'école', 'ecole'],
        'أولياء': ['فضاء الأولياء', 'awlyaa', 'parents', 'parent portal'],
        'عمل': ['وظيفة', 'توظيف', 'emploi', 'job', 'work', 'employment'],
        'بطالة': ['منحة البطالة', 'chômage', 'chomage', 'unemployment'],
        'صحة': ['صحي', 'health', 'santé', 'sante'],
        'صورة': ['صور', 'image', 'images', 'photo', 'photos'],
        'ضغط': ['تصغير', 'compression', 'compress', 'compressor'],
        'تحويل': ['convert', 'converter', 'conversion', 'convertisseur'],
        'عمر': ['سن', 'age', 'âge'],
        'وزن': ['كتلة', 'weight', 'poids'],
        'طقس': ['أحوال جوية', 'weather', 'météo', 'meteo']
    };

    function normalize(value) {
        return String(value || '')
            .toLocaleLowerCase('ar')
            .normalize('NFKD')
            .replace(/\p{M}/gu, '')
            .replace(ARABIC_DIACRITICS, '')
            .replace(/[إأآٱ]/g, 'ا')
            .replace(/[ىي]/g, 'ي')
            .replace(/ة/g, 'ه')
            .replace(/[ؤئ]/g, 'ء')
            .replace(/[^\p{L}\p{N}]+/gu, ' ')
            .trim()
            .replace(/\s+/g, ' ');
    }

    function tokenize(value) {
        return normalize(value).split(' ').filter(function (token) {
            return token && !STOP_WORDS.has(token);
        });
    }

    function getQueryAlternatives(token) {
        const alternatives = [token];
        Object.keys(SYNONYMS).forEach(function (key) {
            const normalizedKey = normalize(key);
            const normalizedValues = SYNONYMS[key].map(normalize);
            if (normalizedKey === token || normalizedValues.includes(token)) {
                alternatives.push(key);
                alternatives.push.apply(alternatives, SYNONYMS[key]);
            }
        });
        return Array.from(new Set(alternatives.map(normalize).filter(Boolean)));
    }

    function collectFields(item, type) {
        if (type === 'procedure') {
            return {
                title: item.title || '',
                source: item.sourceName || '',
                description: item.description || '',
                keywords: item.keywords || [],
                steps: item.steps || [],
                aliases: item.aliases || [],
                metadata: [item.id, item.sourceUrl, item.availabilityStatus]
            };
        }
        return {
            title: item.name || '',
            source: [item.categoryName, item.categoryDescription, item.category].filter(Boolean).join(' '),
            description: item.description || '',
            keywords: item.keywords || [],
            steps: [],
            aliases: item.aliases || [],
            metadata: [item.id, item.slug, item.url]
        };
    }

    function levenshteinWithinOne(a, b) {
        if (Math.abs(a.length - b.length) > 1) return false;
        if (a === b) return true;
        let i = 0;
        let j = 0;
        let edits = 0;
        while (i < a.length && j < b.length) {
            if (a[i] === b[j]) { i++; j++; continue; }
            if (++edits > 1) return false;
            if (a.length > b.length) i++;
            else if (b.length > a.length) j++;
            else { i++; j++; }
        }
        return edits + ((i < a.length || j < b.length) ? 1 : 0) <= 1;
    }

    function matchToken(token, text) {
        if (!text) return 0;
        const normalized = normalize(text);
        const words = tokenize(normalized);
        if (words.includes(token)) return 1;
        if (words.some(function (word) { return word.startsWith(token) || token.startsWith(word); })) return 0.82;
        // Allow a one-character omission/typo in medium-length Arabic, French and English terms.
        if (token.length >= 4 && words.some(function (word) { return levenshteinWithinOne(token, word); })) return 0.68;
        return normalized.includes(token) ? 0.72 : 0;
    }

    function scoreEntry(entry, query) {
        const fields = collectFields(entry.item, entry.type);
        const fieldWeights = [
            ['title', 100], ['keywords', 88], ['aliases', 84],
            ['source', 76], ['description', 54], ['steps', 34], ['metadata', 28]
        ];
        const queryTokens = tokenize(query);
        if (!queryTokens.length) return 0;
        const values = {};
        fieldWeights.forEach(function (field) {
            const value = fields[field[0]];
            values[field[0]] = (Array.isArray(value) ? value : [value]).filter(Boolean).join(' ');
        });
        const matchedScores = queryTokens.map(function (token) {
            let best = 0;
            getQueryAlternatives(token).forEach(function (alternative) {
                fieldWeights.forEach(function (field) {
                    best = Math.max(best, field[1] * matchToken(alternative, values[field[0]]));
                });
            });
            return best;
        });
        if (matchedScores.some(function (score) { return score === 0; })) return 0;
        const normalizedQuery = normalize(query);
        const title = normalize(fields.title);
        let score = matchedScores.reduce(function (sum, value) { return sum + value; }, 0);
        if (title === normalizedQuery) score += 150;
        else if (title.includes(normalizedQuery)) score += 95;
        if (normalize(values.keywords).includes(normalizedQuery)) score += 55;
        if (entry.item.featured && entry.type === 'tool') score += 3;
        return Math.round(score);
    }

    function rankResults(tools, procedures, query, limit) {
        tools = Array.isArray(tools) ? tools : [];
        procedures = Array.isArray(procedures) ? procedures : [];
        limit = Number.isInteger(limit) && limit > 0 ? limit : 12;
        if (!normalize(query)) return [];
        const entries = procedures.map(function (item) { return { item: item, type: 'procedure' }; })
            .concat(tools.filter(function (item) { return item.status !== 'inactive'; })
                .map(function (item) { return { item: item, type: 'tool' }; }));
        return entries.map(function (entry) {
            return Object.assign({}, entry, { score: scoreEntry(entry, query) });
        }).filter(function (entry) { return entry.score > 0; })
            .sort(function (a, b) {
                return b.score - a.score
                    || String(a.type).localeCompare(String(b.type))
                    || String(a.item.title || a.item.name).localeCompare(String(b.item.title || b.item.name), 'ar');
            }).slice(0, limit);
    }

    function escapeHtml(value) {
        return String(value || '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;');
    }
    function highlightText(value, query) {
        const text = String(value || ''), terms = Array.from(new Set(tokenize(query).filter(term => term.length > 1)));
        if (!terms.length) return escapeHtml(text);
        const pattern = terms.map(term => term.replace(/[.*+?^$()|[\]\\]/g, '\\$&')).join('|');
        const matcher = new RegExp('(' + pattern + ')', 'giu');
        return text.split(matcher).map(part => terms.some(term => normalize(part) === term)
            ? '<mark class="search-highlight">' + escapeHtml(part) + '</mark>' : escapeHtml(part)).join('');
    }
    function getSuggestions(tools, procedures, query) {
        const values = procedures.map(item => item.title).concat(tools.filter(item => item.status !== 'inactive').map(item => item.name));
        const terms = tokenize(query), suggestions = [];
        values.forEach(value => {
            const candidate = String(value || '').trim(), normalized = normalize(candidate);
            if (!candidate || normalized.length < 3 || normalized === normalize(query)) return;
            if (terms.length && !terms.some(term => normalized.includes(term) || term.includes(normalized))) return;
            if (!suggestions.some(item => normalize(item) === normalized)) suggestions.push(candidate);
        });
        return suggestions.slice(0, 5);
    }
    function renderSearchResults(container, results, query, total, expanded, suggestions) {
        container.classList.remove('hidden');
        const suggestionHtml = suggestions.length ? '<section class="search-suggestions"><h3 class="search-group-title">اقتراحات البحث</h3><div class="search-suggestion-list">'
            + suggestions.map(value => '<button type="button" class="search-suggestion search-option" data-query="' + escapeHtml(value) + '">' + escapeHtml(value) + '</button>').join('') + '</div></section>' : '';
        if (!results.length) {
            container.innerHTML = suggestionHtml + '<div class="search-item search-empty" role="status">لا توجد نتائج مطابقة لـ «' + escapeHtml(query) + '»</div>';
            return;
        }
        const groups = [
            { type: 'procedure', label: 'منصات وخدمات رقمية', items: results.filter(item => item.type === 'procedure') },
            { type: 'tool', label: 'أدوات مساعدة', items: results.filter(item => item.type === 'tool') }
        ].filter(group => group.items.length);
        const html = groups.map(group => '<section class="search-group"><h3 class="search-group-title">' + group.label + '</h3>'
            + group.items.map(result => {
                const item = result.item, isProcedure = result.type === 'procedure';
                const title = isProcedure ? item.title : item.name;
                const description = isProcedure ? [item.sourceName, item.description].filter(Boolean).join(' — ') : item.description;
                const url = isProcedure ? item.sourceUrl : resolveUrl(item.url);
                return '<a role="option" class="search-item search-option" href="' + escapeHtml(url) + '" target="' + (isProcedure ? '_blank' : '_self') + '" rel="' + (isProcedure ? 'noopener noreferrer' : '') + '">'
                    + '<span class="search-icon" aria-hidden="true">' + (item.icon || '') + '</span><span class="search-item-content"><strong>' + highlightText(title, query) + '</strong><span>'
                    + highlightText(String(description || '').slice(0, 140), query) + '</span></span><span class="search-item-arrow" aria-hidden="true">←</span></a>';
            }).join('') + '</section>').join('');
        const more = !expanded && total > results.length ? '<button type="button" class="search-more search-option" data-action="show-all">عرض جميع النتائج (' + total + ')</button>'
            : (expanded && total > 12 ? '<button type="button" class="search-more search-option" data-action="show-less">عرض نتائج أقل</button>' : '');
        container.innerHTML = suggestionHtml + html + more;
    }
    window.ToolsDZSearchEngine = { normalize, tokenize, scoreEntry, rankResults, highlightText, getSuggestions };
    window.initSearch = function (toolsData, proceduresData) {
        const input = document.getElementById('main-search'), panel = document.getElementById('search-results');
        if (!input || !panel || input.dataset.searchInitialized === 'true') return;
        input.dataset.searchInitialized = 'true';
        const tools = Array.isArray(toolsData) ? toolsData : [], procedures = Array.isArray(proceduresData) ? proceduresData : [];
        document.body.appendChild(panel);
        panel.setAttribute('role', 'listbox');
        panel.setAttribute('aria-label', 'نتائج البحث والاقتراحات');
        function position() {
            if (panel.classList.contains('hidden')) return;
            const rect = input.getBoundingClientRect(), vh = window.visualViewport?.height || window.innerHeight, vw = window.visualViewport?.width || window.innerWidth;
            const top = Math.min(rect.bottom + 6, vh - 8);
            panel.style.top = top + 'px'; panel.style.left = Math.max(8, Math.min(rect.left, vw - rect.width - 8)) + 'px';
            panel.style.width = Math.min(rect.width, vw - 16) + 'px'; panel.style.maxHeight = Math.min(520, Math.max(120, vh - top - 8)) + 'px';
        }
        let suppressFocusRender = false;
        function hide(restoreFocus = false) {
            panel.classList.add('hidden');
            input.setAttribute('aria-expanded', 'false');
            if (restoreFocus) {
                suppressFocusRender = true;
                input.focus();
            }
        }
        function render(value) {
            const query = String(value || '').trim();
            if (!query) renderSearchResults(panel, [], '', 0, false, getSuggestions(tools.filter(item => item.featured), procedures, ''));
            else {
                const all = rankResults(tools, procedures, query, Number.MAX_SAFE_INTEGER);
                renderSearchResults(panel, all.slice(0, 12), query, all.length, false, getSuggestions(tools, procedures, query));
            }
            input.setAttribute('aria-expanded', 'true'); position();
        }
        function focusOption(direction) {
            const options = Array.from(panel.querySelectorAll('.search-option'));
            if (!options.length) return;
            const current = options.indexOf(document.activeElement);
            options[(current + direction + options.length) % options.length].focus();
        }
        input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list');
        input.setAttribute('aria-controls', 'search-results'); input.setAttribute('aria-haspopup', 'listbox'); input.setAttribute('aria-expanded', 'false');
        input.addEventListener('input', event => render(event.target.value));
        input.addEventListener('focus', () => {
            if (suppressFocusRender) { suppressFocusRender = false; return; }
            render(input.value);
        });
        input.addEventListener('keydown', event => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); if (panel.classList.contains('hidden')) render(input.value); focusOption(event.key === 'ArrowDown' ? 1 : -1); }
            if (event.key === 'Enter' && !panel.classList.contains('hidden')) { const first = panel.querySelector('.search-option'); if (first) { event.preventDefault(); first.click(); } }
            if (event.key === 'Escape') hide();
        });
        panel.addEventListener('keydown', event => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); focusOption(event.key === 'ArrowDown' ? 1 : -1); }
            if (event.key === 'Escape') { event.preventDefault(); hide(true); }
        });
        panel.addEventListener('click', event => {
            const suggestion = event.target.closest('.search-suggestion');
            if (suggestion) { input.value = suggestion.dataset.query; input.focus(); render(input.value); return; }
            const action = event.target.closest('[data-action]');
            if (action) {
                const all = rankResults(tools, procedures, input.value, Number.MAX_SAFE_INTEGER);
                const expanded = action.dataset.action === 'show-all';
                renderSearchResults(panel, expanded ? all : all.slice(0, 12), input.value, all.length, expanded, getSuggestions(tools, procedures, input.value));
                input.focus(); position();
            }
        });
        // The input has a decorative search icon layered over it, while the
        // results panel is portaled to <body>. Treat the complete search box
        // and the panel as one logical region instead of comparing event.target
        // with the input node (which can be an overlaid child or wrapper).
        const searchRegion = input.closest('.search-box') || input.parentElement;
        function isInsideSearchRegion(event) {
            const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
            return path.includes(input) || path.includes(searchRegion) || path.includes(panel)
                || input.contains(event.target) || Boolean(searchRegion?.contains(event.target))
                || panel.contains(event.target);
        }
        document.addEventListener('pointerdown', event => {
            if (!isInsideSearchRegion(event)) hide();
        }, true);

        // Focus may move from the input into a result (or back) without
        // leaving the logical search region. Close only when focus actually
        // leaves both portaled elements; this avoids a global focusin race.
        function handleSearchFocusOut(event) {
            const next = event.relatedTarget;
            if (next === input || panel.contains(next) || searchRegion?.contains(next)) return;
            hide();
        }
        input.addEventListener('focusout', handleSearchFocusOut);
        panel.addEventListener('focusout', handleSearchFocusOut);
        window.addEventListener('scroll', position, { passive: true, capture: true });
        window.addEventListener('resize', position, { passive: true });
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', position);
            window.visualViewport.addEventListener('scroll', position);
        }
    };
})();
