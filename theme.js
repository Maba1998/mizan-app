/* ميزان — اختيار المظهر.
   يقرأ الاختيار من مفتاح مستقل (mizan.ui.v1) لا علاقة له ببياناتك المالية
   (mizan.db.v1)، ويطبّقه على <html> قبل أول رسم للشاشة حتى لا يظهر وميض.
   لا يرسل شيئاً ولا يلمس أي بيانات محفوظة. */
(function () {
    'use strict';

    var KEY = 'mizan.ui.v1';
    var THEMES = [
        { id: 'light', name: 'فاتح', meta: '#fdfcfb', dots: ['#c95f5b', '#fdfcfb', '#4d3533'] },
        { id: 'dark', name: 'ليلي', meta: '#171412', dots: ['#e0837b', '#171412', '#f2e9e2'] },
        { id: 'sand', name: 'رمل', meta: '#f6efe2', dots: ['#b1732e', '#f6efe2', '#4a3a26'] },
        { id: 'sea', name: 'بحر', meta: '#eef3f6', dots: ['#2f7d8c', '#eef3f6', '#21343c'] },
        { id: 'dusk', name: 'غروب', meta: '#f5eff4', dots: ['#8b5f9e', '#f5eff4', '#3a2b3c'] }
    ];
    var DEFAULT = 'light';

    function byId(id) {
        for (var i = 0; i < THEMES.length; i += 1) {
            if (THEMES[i].id === id) return THEMES[i];
        }
        return null;
    }

    function readTheme() {
        try {
            var raw = window.localStorage.getItem(KEY);
            if (!raw) return DEFAULT;
            var saved = JSON.parse(raw);
            if (saved && typeof saved.theme === 'string' && byId(saved.theme)) return saved.theme;
        } catch (err) {
            /* تخزين غير متاح أو قيمة قديمة: نكمل بالمظهر الافتراضي */
        }
        return DEFAULT;
    }

    function saveTheme(id) {
        try {
            var raw = window.localStorage.getItem(KEY);
            var saved = null;
            if (raw) {
                try {
                    saved = JSON.parse(raw);
                } catch (err) {
                    saved = null;
                }
            }
            if (!saved || typeof saved !== 'object') saved = {};
            saved.theme = id;
            window.localStorage.setItem(KEY, JSON.stringify(saved));
        } catch (err) {
            /* الحفظ فشل: المظهر يبقى مطبّقاً لهذه الجلسة فقط */
        }
    }

    var current = readTheme();

    function paint(id) {
        var theme = byId(id) || byId(DEFAULT);
        document.documentElement.setAttribute('data-theme', theme.id);
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', theme.meta);
    }

    paint(current);

    function dot(color) {
        var el = document.createElement('span');
        el.className = 'mz-theme-dot';
        el.style.background = color;
        return el;
    }

    function mount() {
        if (document.querySelector('.mz-theme')) return;

        var wrap = document.createElement('div');
        wrap.className = 'mz-theme';

        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'mz-theme-btn';
        button.setAttribute('aria-haspopup', 'true');
        button.setAttribute('aria-expanded', 'false');
        button.setAttribute('aria-label', 'تغيير مظهر التطبيق');
        button.title = 'تغيير مظهر التطبيق';

        var buttonDots = document.createElement('span');
        buttonDots.className = 'mz-theme-dots';
        var label = document.createElement('span');
        label.textContent = 'المظهر';
        button.appendChild(buttonDots);
        button.appendChild(label);

        var panel = document.createElement('div');
        panel.className = 'mz-theme-panel';
        panel.setAttribute('role', 'menu');
        panel.setAttribute('aria-label', 'اختر مظهر التطبيق');
        panel.hidden = true;

        var heading = document.createElement('div');
        heading.className = 'mz-theme-head';
        heading.textContent = 'المظهر';
        panel.appendChild(heading);

        var options = [];

        THEMES.forEach(function (theme) {
            var option = document.createElement('button');
            option.type = 'button';
            option.className = 'mz-theme-opt';
            option.setAttribute('role', 'menuitemradio');
            option.setAttribute('aria-checked', String(theme.id === current));
            option.dataset.theme = theme.id;

            theme.dots.forEach(function (color) {
                option.appendChild(dot(color));
            });

            var name = document.createElement('span');
            name.className = 'mz-theme-name';
            name.textContent = theme.name;
            option.appendChild(name);

            var check = document.createElement('span');
            check.className = 'mz-theme-check';
            check.setAttribute('aria-hidden', 'true');
            check.textContent = '✓';
            option.appendChild(check);

            option.addEventListener('click', function () {
                current = theme.id;
                paint(current);
                saveTheme(current);
                syncDots();
                close(true);
            });

            options.push(option);
            panel.appendChild(option);
        });

        function syncDots() {
            var theme = byId(current) || byId(DEFAULT);
            buttonDots.textContent = '';
            theme.dots.forEach(function (color) {
                buttonDots.appendChild(dot(color));
            });
            options.forEach(function (option) {
                option.setAttribute('aria-checked', String(option.dataset.theme === theme.id));
            });
        }

        function open() {
            panel.hidden = false;
            button.setAttribute('aria-expanded', 'true');
            var active = panel.querySelector('[aria-checked="true"]');
            if (active) active.focus();
        }

        function close(returnFocus) {
            if (panel.hidden) return;
            panel.hidden = true;
            button.setAttribute('aria-expanded', 'false');
            if (returnFocus) button.focus();
        }

        button.addEventListener('click', function (event) {
            event.stopPropagation();
            if (panel.hidden) open();
            else close(false);
        });

        panel.addEventListener('click', function (event) {
            event.stopPropagation();
        });

        document.addEventListener('click', function () {
            close(false);
        });

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') close(true);
        });

        wrap.appendChild(button);
        wrap.appendChild(panel);

        var head = document.querySelector('.mz-shell-head');
        if (head) {
            head.classList.add('mz-has-theme');
            head.appendChild(wrap);
        } else {
            wrap.className = 'mz-theme mz-theme--float';
            document.body.appendChild(wrap);
        }

        syncDots();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mount);
    } else {
        mount();
    }
})();
