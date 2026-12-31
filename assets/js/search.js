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
        if (token.length >= 5 && words.some(function (word) { return levenshteinWithinOne(token, word); })) return 0.68;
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
        return String(value || '')
            .replaceAll('&', '&amp;').replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;').replaceAll('"', '&quot;')
            .replaceAll("'", '&#039;');
    }

    function renderSearchResults(container, results, query) {
        container.classList.remove('hidden');
        if (!results.length) {
            container.innerHTML = '<div class="search-item search-empty">لا توجد منصات أو أدوات مطابقة لـ «' + escapeHtml(query) + '»</div>';
            return;
        }
        const groups = [
            { type: 'procedure', label: 'منصات وخدمات رقمية', items: results.filter(function (result) { return result.type === 'procedure'; }) },
            { type: 'tool', label: 'أدوات مساعدة', items: results.filter(function (result) { return result.type === 'tool'; }) }
        ].filter(function (group) { return group.items.length; });
        container.innerHTML = groups.map(function (group) {
            return '<div class="search-group" data-result-type="' + group.type + '">'
                + '<h3 class="search-group-title">' + group.label + '</h3>'
                + group.items.map(function (result) {
                    const item = result.item;
                    const type = result.type;
                    const title = type === 'procedure' ? item.title : item.name;
                    const description = type === 'procedure' ? item.sourceName + ' — ' + item.description : item.description;
                    const url = type === 'procedure' ? item.sourceUrl : resolveUrl(item.url);
                    return '<a href="' + escapeHtml(url) + '" class="search-item" target="' + (type === 'procedure' ? '_blank' : '_self') + '" rel="' + (type === 'procedure' ? 'noopener noreferrer' : '') + '">'
                        + '<span class="search-icon" aria-hidden="true">' + (item.icon || '<i class="fa-solid fa-link"></i>') + '</span>'
                        + '<span class="search-item-content"><strong>' + escapeHtml(title) + '</strong>'
                        + '<span>' + escapeHtml(String(description || '').substring(0, 120)) + (String(description || '').length > 120 ? '…' : '') + '</span></span>'
                        + '<span class="search-item-arrow" aria-hidden="true">←</span></a>';
                }).join('')
                + '</div>';
        }).join('');
    }

    window.ToolsDZSearchEngine = { normalize: normalize, tokenize: tokenize, scoreEntry: scoreEntry, rankResults: rankResults };

    window.initSearch = function (toolsData, proceduresData) {
        const searchInput = document.getElementById('main-search');
        const searchResults = document.getElementById('search-results');
        if (!searchInput || !searchResults || searchInput.dataset.searchInitialized === 'true') return;
        searchInput.dataset.searchInitialized = 'true';
        const tools = Array.isArray(toolsData) ? toolsData : [];
        const procedures = Array.isArray(proceduresData) ? proceduresData : [];
        document.body.appendChild(searchResults);

        function positionResults() {
            if (searchResults.classList.contains('hidden')) return;
            const rect = searchInput.getBoundingClientRect();
            const viewportHeight = window.visualViewport && window.visualViewport.height || window.innerHeight;
            const viewportWidth = window.visualViewport && window.visualViewport.width || window.innerWidth;
            const margin = 8;
            const top = Math.min(rect.bottom + 6, viewportHeight - margin);
            const availableBelow = Math.max(120, viewportHeight - top - margin);
            searchResults.style.top = top + 'px';
            searchResults.style.left = Math.max(margin, Math.min(rect.left, viewportWidth - rect.width - margin)) + 'px';
            searchResults.style.width = Math.min(rect.width, viewportWidth - margin * 2) + 'px';
            searchResults.style.maxHeight = Math.min(520, availableBelow) + 'px';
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
            renderSearchResults(searchResults, rankResults(tools, procedures, query, 12), String(value).trim());
            searchInput.setAttribute('aria-expanded', 'true');
            positionResults();
        }

        searchInput.setAttribute('aria-haspopup', 'listbox');
        searchInput.setAttribute('aria-expanded', 'false');
        searchInput.addEventListener('input', function (event) { search(event.target.value); });
        searchInput.addEventListener('focus', function () { if (searchInput.value.trim()) search(searchInput.value); });
        searchInput.addEventListener('blur', function () { window.setTimeout(hideResults, 180); });
        window.addEventListener('scroll', positionResults, { passive: true, capture: true });
        window.addEventListener('resize', positionResults, { passive: true });
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', positionResults, { passive: true });
            window.visualViewport.addEventListener('scroll', positionResults, { passive: true });
        }
        document.addEventListener('pointerdown', function (event) {
            if (event.target === searchInput || searchResults.contains(event.target)) return;
            hideResults();
        });
    };
})();
