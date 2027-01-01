document.addEventListener('DOMContentLoaded', function() {
    function setNoIndex() {
        let robots = document.querySelector('meta[name="robots"]');
        if (!robots) {
            robots = document.createElement('meta');
            robots.name = 'robots';
            document.head.appendChild(robots);
        }
        robots.content = 'noindex, follow';
    }

    const params = CompanyApp.getQueryParams();
    const queryCompanyId = params.get('companyId') || params.get('id');
    const querySlug = params.get('slug');

    const listContainer = document.getElementById('packages-list');
    const searchInput = document.getElementById('pkg-search');

    let allCompanyPackages = [];
    let currentCompany = null;
    let currentSearch = '';

    if (!queryCompanyId && !querySlug) {
        setNoIndex();
        window.location.href = './';
        return;
    }

    let rendered = false;
    const initialCompanies = CompanyApp.getInitialCompanies ? CompanyApp.getInitialCompanies() : [];
    const instantComp = CompanyApp.findCompany ? CompanyApp.findCompany(initialCompanies, params) : null;
    if (instantComp) {
        currentCompany = instantComp;
        setupCompanyHeader(currentCompany);
        updateSEOAndSchema(currentCompany, []);
    }
    const cachedData = CompanyApp.loadFromCache();
    if (cachedData && Array.isArray(cachedData.companies)) {
        const matched = CompanyApp.findCompany ? CompanyApp.findCompany(cachedData.companies, params) : cachedData.companies.find(c => (queryCompanyId && String(c.id) === String(queryCompanyId)) || (querySlug && c.slug === querySlug));
        if (matched) {
            currentCompany = matched;
            setupCompanyHeader(currentCompany);
            const allPackages = cachedData.packages || [];
            allCompanyPackages = allPackages.filter(p => String(p.companyId) === String(currentCompany.id));
            updateSEOAndSchema(currentCompany, allCompanyPackages);
            applyFilter();
            rendered = true;
        }
    }

    CompanyApp.fetchData(data => {
        const companies = data.companies || [];
        currentCompany = CompanyApp.findCompany ? CompanyApp.findCompany(companies, params) : companies.find(c => (queryCompanyId && String(c.id) === String(queryCompanyId)) || (querySlug && c.slug === querySlug));

        if (!currentCompany) {
            if (!rendered && instantComp) {
                showError('تعذر تحميل القائمة. راجع صفحة الشركة أو أعد المحاولة لاحقًا.');
            } else if (!rendered) {
                setNoIndex();
                CompanyApp.showToast('عذراً، الشركة غير موجودة');
                setTimeout(() => { window.location.href = './'; }, 1500);
            }
            return;
        }

        setupCompanyHeader(currentCompany);

        const allPackages = data.packages || [];
        allCompanyPackages = allPackages.filter(p => String(p.companyId) === String(currentCompany.id));

        updateSEOAndSchema(currentCompany, allCompanyPackages);
        applyFilter();
    }, msg => {
        if (!rendered) showError(msg);
    }, rendered);

    function setupCompanyHeader(comp) {
        const compName = comp.arName || comp.name || 'الشركة';
        const backUrl = comp.slug ? `details?slug=${encodeURIComponent(comp.slug)}` : `details?id=${encodeURIComponent(comp.id)}`;
        const fullBackUrl = `https://connecttag.org/tools/telecom/company/${backUrl}`;
        const canonicalUrl = comp.slug
            ? `https://connecttag.org/tools/telecom/company/packages?slug=${encodeURIComponent(comp.slug)}`
            : `https://connecttag.org/tools/telecom/company/packages?companyId=${encodeURIComponent(comp.id)}`;

        const headingEl = document.getElementById('page-heading');
        if (headingEl) headingEl.textContent = `باقات وعروض ${compName}`;

        const breadcrumbEl = document.querySelector('site-breadcrumb');
        if (breadcrumbEl) {
            breadcrumbEl.setAttribute('items', JSON.stringify([
                { title: 'الرئيسية', url: 'https://connecttag.org/' },
                { title: 'الأدوات', url: 'https://connecttag.org/tools/' },
                { title: 'الاتصالات والإنترنت', url: 'https://connecttag.org/tools/telecom/' },
                { title: 'دليل شركات الاتصالات', url: 'https://connecttag.org/tools/telecom/company/' },
                { title: compName, url: fullBackUrl, id: 'breadcrumb-company-link' },
                { title: 'باقات وعروض الإنترنت', url: canonicalUrl }
            ]));
        }

        const crumbLink = document.getElementById('breadcrumb-company-link');
        if (crumbLink) {
            crumbLink.textContent = compName;
            crumbLink.href = backUrl;
        }

        const backBtn = document.getElementById('btn-back-company');
        if (backBtn) backBtn.href = backUrl;

        if (comp.logo) {
            const logoEl = document.getElementById('comp-badge-logo');
            if (logoEl) {
                logoEl.src = comp.logo;
                logoEl.alt = compName;
                logoEl.style.display = 'inline-block';
            }
        }
    }

    let searchTimeout;
    searchInput.addEventListener('input', function() {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            currentSearch = searchInput.value.trim().toLowerCase();
            applyFilter();
        }, 150);
    });

    function applyFilter() {
        let filtered = allCompanyPackages;
        if (currentSearch) {
            filtered = allCompanyPackages.filter(p => {
                const title = (p.arTitle || p.title || '').toLowerCase();
                const duration = (p.duration || '').toLowerCase();
                const code = (p.codeActivate || '').toLowerCase();
                const price = String(p.price || '');
                return title.includes(currentSearch) || duration.includes(currentSearch) || code.includes(currentSearch) || price.includes(currentSearch);
            });
        }
        renderPackages(filtered);
    }

    function packagePrice(p) {
        const amount = Number(p.price);
        return Number.isFinite(amount) && amount > 0 ? amount.toLocaleString() : '';
    }

    function renderPackages(packages) {
        listContainer.innerHTML = '';
        if (packages.length === 0) {
            listContainer.innerHTML = `
                <div class="col-12" style="grid-column: 1 / -1;">
                    <div class="empty-state">
                        <i class="fa-solid fa-box-open fa-3x"></i>
                        <h3>${currentSearch ? 'لا توجد باقات مطابقة للبحث' : 'لم ترد باقات لهذه الشركة في الدليل'}</h3>
                        <p class="text-muted">${currentSearch ? 'جرّب عبارة بحث أخرى.' : 'راجع موقع الشركة لمعرفة عروضها الحالية.'}</p>
                    </div>
                </div>
            `;
            return;
        }

        packages.forEach(p => {
            const title = p.arTitle || p.title || 'باقة إنترنت';
            const price = packagePrice(p);
            const duration = p.duration ? `صلاحية ${p.duration}` : 'لم تُذكر الصلاحية';
            const code = p.codeActivate || '-';
            const dialCode = encodeURIComponent(code);

            const card = document.createElement('div');
            card.className = 'pkg-card';
            card.innerHTML = `
                <div class="pkg-title">${title}</div>
                <div class="pkg-price-wrap">
                    <div class="pkg-price">${price || 'السعر غير مذكور'}</div>
                    ${price ? '<span class="pkg-currency">ريال يمني</span>' : ''}
                </div>
                <div class="pkg-duration">
                    <i class="fa-regular fa-calendar-check"></i> ${duration}
                </div>
                <div class="activate-box">
                    <span class="activate-label">كود تفعيل الباقة المباشر</span>
                    <div class="code-action-row">
                        <span class="activate-code">${code}</span>
                        <div class="actions-btn-group">
                            <button class="btn-act" onclick="copyText('${code}')" title="نسخ الكود">
                                <i class="fa-regular fa-copy"></i> نسخ
                            </button>
                            ${code !== '-' ? `
                            <a href="tel:${dialCode}" class="btn-act" title="طلب الكود فوراً">
                                <i class="fa-solid fa-phone"></i> اتصال
                            </a>` : ''}
                        </div>
                    </div>
                </div>
            `;
            listContainer.appendChild(card);
        });
    }

    function updateSEOAndSchema(comp, packages) {
        const compName = comp.arName || comp.name || 'الشركة';
        const pageTitle = `باقات وعروض ${compName} - الأسعار وأكواد التفعيل | كونكت تاق`;
        const pageDesc = `ابحث في باقات ${compName} حسب الاسم أو السعر أو الصلاحية، وراجع شروط الباقة قبل استخدام كود التفعيل.`;
        const currentUrl = comp.slug
            ? `https://connecttag.org/tools/telecom/company/packages?slug=${encodeURIComponent(comp.slug)}`
            : `https://connecttag.org/tools/telecom/company/packages?companyId=${encodeURIComponent(comp.id)}`;
        const logoUrl = comp.logo || 'https://connecttag.org/assets/img/covers/telecom-packages-cover.webp';

        document.title = pageTitle;
        document.getElementById('meta-description')?.setAttribute('content', pageDesc);
        document.getElementById('canonical-url')?.setAttribute('href', currentUrl);

        document.querySelector('meta[property="og:title"]')?.setAttribute('content', pageTitle);
        document.querySelector('meta[property="og:description"]')?.setAttribute('content', pageDesc);
        document.querySelector('meta[property="og:url"]')?.setAttribute('content', currentUrl);
        document.querySelector('meta[property="og:image"]')?.setAttribute('content', logoUrl);

        document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', pageTitle);
        document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', pageDesc);
        document.querySelector('meta[name="twitter:url"]')?.setAttribute('content', currentUrl);
        document.querySelector('meta[name="twitter:image"]')?.setAttribute('content', logoUrl);

        const schemaEl = document.getElementById('schema-packages');
        if (!schemaEl) return;
        if (!packages.length) {
            schemaEl.textContent = JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'WebPage',
                name: pageTitle,
                url: currentUrl,
                description: pageDesc
            });
            return;
        }
        const schemaData = {
            "@context": "https://schema.org/",
            "@type": "ItemList",
            "name": `باقات ${compName}`,
            "description": pageDesc,
            "itemListElement": packages.slice(0, 10).map((p, index) => ({
                "@type": "ListItem",
                "position": index + 1,
                "name": p.arTitle || p.title,
                "description": [packagePrice(p) && `${packagePrice(p)} ريال يمني`, p.duration].filter(Boolean).join(' - ')
            }))
        };
        schemaEl.textContent = JSON.stringify(schemaData);
    }

    window.copyText = function(text) {
        if (!text || text === '-') return;
        navigator.clipboard.writeText(text).then(() => {
            CompanyApp.showToast('تم نسخ الكود: ' + text);
        }).catch(() => {
            CompanyApp.showToast('تعذر النسخ');
        });
    };

    function showError(message) {
        listContainer.innerHTML = `<div class="col-12 text-center py-5 text-danger font-weight-bold" style="grid-column: 1 / -1;"><i class="fa-solid fa-circle-exclamation fa-2x mb-3"></i><p>${message}</p></div>`;
    }
});
