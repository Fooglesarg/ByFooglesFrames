/* ==========================================================
   Intro "Revelado" (~10 s) antes de mostrar el sitio.
   - Se ve una sola vez por visita (sessionStorage).
   - No sale con "reducir movimiento" ni con conexión lenta o ahorro de datos.
   - Se saltea tocando en cualquier lado, con el botón o con Esc.
   - Para verla de nuevo: byfooglesframes.com/?intro
   Va al principio de <body>, sin defer, para que el sitio no se vea antes.
   ========================================================== */
(function () {
    'use strict';

    var forzar = /[?&]intro\b/.test(location.search);
    try { if (!forzar && sessionStorage.getItem('intro-vista')) return; } catch (e) { /* sin storage: se muestra */ }
    var reducir = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var red = navigator.connection || {};
    var lenta = red.saveData || /2g$/.test(red.effectiveType || '');
    if (!forzar && (reducir || lenta)) return;
    if (!document.body || !Element.prototype.animate) return;
    try { sessionStorage.setItem('intro-vista', '1'); } catch (e) { /* nada */ }

    /* Las 12 fotos de la hoja de contactos. La 6 es la elegida. */
    var FOTOS = [
        'images/Social/TokyoStream/28',
        'images/Estudio/DaVinci/1',
        'images/Paisaje/Ushuaia/Horizontales/6',
        'images/Social/TokyoStream/34',
        'images/Estudio/Bodegon/1 (20)',
        'images/Estudio/UADE/2 (3)',
        'images/Social/TokyoStream/5',
        'images/Paisaje/Tandil/intro',
        'images/Social/TokyoStream/38',
        'images/Astrofotografia/Cosmos/1 (2)',
        'images/Estudio/DaVinci/6',
        'images/Street/2 (3)'
    ];
    var ELEGIDA = 5;
    var mini = function (f) { return encodeURI(f + '-mini.webp'); };
    var dos = function (n) { return (n < 10 ? '0' : '') + n; };

    /* ---------- armado ---------- */
    var raiz = document.documentElement;
    raiz.classList.add('intro-activa');

    var intro = document.createElement('div');
    intro.className = 'intro';
    intro.setAttribute('role', 'dialog');
    intro.setAttribute('aria-label', 'Presentación de ByFooglesFrames');

    var cinta = '';
    for (var v = 0; v < 2; v++) {
        FOTOS.forEach(function (f, i) {
            cinta += '<figure><img src="' + mini(f) + '" alt="" decoding="async"><figcaption>' + dos(i + 1) + (v ? 'B' : 'A') + ' ▸</figcaption></figure>';
        });
    }
    var hoja = FOTOS.map(function (f, i) {
        return '<figure><img src="' + mini(f) + '" alt="" decoding="async"><span>' + dos(i + 1) + '</span></figure>';
    }).join('');

    intro.innerHTML =
        '<div class="intro-hud" aria-hidden="true"><span class="intro-rec"><i></i>REC · BYFOOGLESFRAMES</span><span class="intro-estado">TIRA DE NEGATIVOS · 35 MM</span></div>' +
        '<i class="intro-esq e1"></i><i class="intro-esq e2"></i><i class="intro-esq e3"></i><i class="intro-esq e4"></i>' +
        '<div class="intro-tira" aria-hidden="true"><div class="intro-cinta">' + cinta + '</div></div>' +
        '<div class="intro-hoja" aria-hidden="true">' + hoja + '</div>' +
        '<svg class="intro-circulo" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><ellipse cx="50" cy="50" rx="48" ry="46" pathLength="1" transform="rotate(-8 50 50)"/></svg>' +
        '<div class="intro-foco" aria-hidden="true"><img src="' + mini(FOTOS[ELEGIDA]) + '" alt=""></div>' +
        '<div class="intro-flash" aria-hidden="true"></div>' +
        '<div class="intro-titulo">' +
            '<span class="intro-pastilla"><i></i>Portfolio de fotografía · Argentina</span>' +
            '<p class="intro-marca">ByFoogles<b>Frames</b></p>' +
            '<span class="intro-linea"></span>' +
            '<span class="intro-autor">Facundo N. Delgado Ojeda · Canon R8</span>' +
            '<span class="intro-web">byfooglesframes.com · @byfoogles.frames</span>' +
        '</div>' +
        '<button class="intro-saltar" type="button">Saltar intro ›</button>';
    document.body.insertBefore(intro, document.body.firstChild);

    var $ = function (s) { return intro.querySelector(s); };
    var $$ = function (s) { return [].slice.call(intro.querySelectorAll(s)); };
    var estado = $('.intro-estado');
    var tira = $('.intro-tira');
    var cintaEl = $('.intro-cinta');
    var celdas = $$('.intro-hoja figure');
    var circulo = $('.intro-circulo');
    var elipse = $('.intro-circulo ellipse');
    var foco = $('.intro-foco');
    var focoImg = $('.intro-foco img');
    var titulo = $$('.intro-titulo > *');

    /* La versión grande de la foto elegida para el revelado a pantalla completa */
    var grande = new Image();
    grande.src = encodeURI(FOTOS[ELEGIDA] + '.webp');

    /* ---------- utilidades de tiempo ---------- */
    var relojes = [];
    var terminado = false;
    var en = function (ms, fn) { relojes.push(setTimeout(function () { if (!terminado) fn(); }, ms)); };
    var curva = 'cubic-bezier(0.16, 1, 0.3, 1)';
    var anim = function (el, cuadros, opc) {
        opc.fill = 'both';
        return el.animate(cuadros, opc);
    };
    var poner = function (texto) {
        estado.style.opacity = 0;
        en(220, function () { estado.textContent = texto; estado.style.opacity = 1; });
    };
    var caja = function (el) { return el.getBoundingClientRect(); };

    /* ---------- cierre ---------- */
    function cerrar(rapido) {
        if (terminado) return;
        terminado = true;
        relojes.forEach(clearTimeout);
        document.removeEventListener('keydown', tecla);
        var salida = intro.animate([{ opacity: 1 }, { opacity: 0 }], { duration: rapido ? 380 : 800, easing: 'ease', fill: 'forwards' });
        salida.onfinish = function () {
            intro.remove();
            raiz.classList.remove('intro-activa');
        };
    }
    function tecla(e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cerrar(true); } }
    intro.addEventListener('click', function () { cerrar(true); });
    document.addEventListener('keydown', tecla);
    $('.intro-saltar').focus({ preventScroll: true });

    /* ---------- espera a que carguen las fotos (máx. 2,5 s) ---------- */
    var imgs = $$('.intro-hoja img');
    var listas = 0;
    var arrancado = false;
    function una() { if (++listas >= imgs.length) arrancar(); }
    imgs.forEach(function (im) {
        if (im.complete) una();
        else { im.addEventListener('load', una); im.addEventListener('error', una); }
    });
    setTimeout(arrancar, 2500);

    /* ---------- la secuencia ---------- */
    function arrancar() {
        if (arrancado || terminado) return;
        arrancado = true;

        /* 1. Tira de negativos que corre (0 – 2,6 s) */
        anim(tira, [{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
        var recorrido = Math.max(0, cintaEl.scrollWidth - innerWidth * 0.9);
        anim(cintaEl, [{ transform: 'translateX(0)' }, { transform: 'translateX(' + -recorrido + 'px)' }],
            { duration: 2700, easing: 'cubic-bezier(0.45, 0, 0.25, 1)' });
        en(2250, function () {
            anim(tira, [{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(6px)' }], { duration: 400 });
        });

        /* 2. Hoja de contactos: los cuadros se revelan de negativo a positivo (2,5 – 4,6 s) */
        en(2450, function () { poner('HOJA DE CONTACTOS · 12 CUADROS'); });
        celdas.forEach(function (c, i) {
            var img = c.querySelector('img');
            en(2500 + i * 150, function () {
                anim(c, [
                    { opacity: 0, transform: 'translateY(16px) scale(0.94)' },
                    { opacity: 1, transform: 'none' }
                ], { duration: 650, easing: curva });
                anim(img, [
                    { filter: 'invert(1) hue-rotate(180deg) brightness(0.75)' },
                    { filter: 'invert(1) hue-rotate(180deg) brightness(1.1)', offset: 0.35 },
                    { filter: 'none' }
                ], { duration: 900, easing: 'ease-out' });
            });
        });

        /* 3. Círculo con lápiz rojo sobre el cuadro 06 (4,6 – 5,5 s) */
        en(4650, function () {
            var r = caja(celdas[ELEGIDA]);
            var mx = r.width * 0.14, my = r.height * 0.16;
            circulo.style.left = (r.left - mx) + 'px';
            circulo.style.top = (r.top - my) + 'px';
            circulo.style.width = (r.width + mx * 2) + 'px';
            circulo.style.height = (r.height + my * 2) + 'px';
            anim(circulo, [{ opacity: 0 }, { opacity: 1 }], { duration: 120 });
            anim(elipse, [{ strokeDasharray: '0 1' }, { strokeDasharray: '1 0' }], { duration: 620, easing: 'cubic-bezier(0.6, 0, 0.3, 1)' });
            poner('CUADRO ' + dos(ELEGIDA + 1) + ' · ELEGIDO');
        });
        en(5150, function () {
            celdas.forEach(function (c, i) {
                if (i !== ELEGIDA) anim(c, [{ opacity: 1 }, { opacity: 0.25 }], { duration: 400 });
            });
        });

        /* 4. El cuadro elegido llena la pantalla y se "revela" (5,6 – 6,8 s) */
        en(5600, function () {
            var r = caja(celdas[ELEGIDA]);
            if (grande.complete && grande.naturalWidth) focoImg.src = grande.src;
            foco.style.display = 'block';
            anim(foco, [
                { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: '6px' },
                { left: '0px', top: '0px', width: innerWidth + 'px', height: innerHeight + 'px', borderRadius: '0px' }
            ], { duration: 900, easing: 'cubic-bezier(0.7, 0, 0.2, 1)' });
            anim($('.intro-hoja'), [{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: 250 });
            anim(circulo, [{ opacity: 1 }, { opacity: 0 }], { duration: 250 });
        });
        en(6450, function () {
            anim($('.intro-flash'), [{ opacity: 0 }, { opacity: 0.85, offset: 0.25 }, { opacity: 0 }], { duration: 750, easing: 'ease-out' });
            anim(focoImg, [
                { filter: 'none', transform: 'scale(1)' },
                { filter: 'brightness(0.32) saturate(0.8) blur(3px)', transform: 'scale(1.06)' }
            ], { duration: 2600, easing: 'ease-out' });
            poner('BYFOOGLESFRAMES.COM · ARGENTINA');
        });

        /* 5. Marca (6,8 – 9,3 s) */
        var aparecer = function (el, demora) {
            en(demora, function () {
                anim(el, [
                    { opacity: 0, transform: 'translateY(14px)', filter: 'blur(6px)' },
                    { opacity: 1, transform: 'none', filter: 'blur(0)' }
                ], { duration: 700, easing: curva });
            });
        };
        aparecer(titulo[0], 6800);
        en(6950, function () {
            anim(titulo[1], [
                { opacity: 1, clipPath: 'inset(0 100% 0 0)', filter: 'blur(10px)', letterSpacing: '0.12em' },
                { opacity: 1, clipPath: 'inset(0 0 0 0)', filter: 'blur(0)', letterSpacing: '-0.02em' }
            ], { duration: 1000, easing: curva });
        });
        en(7350, function () {
            anim(titulo[2], [{ opacity: 1, transform: 'scaleX(0)' }, { opacity: 1, transform: 'scaleX(1)' }], { duration: 700, easing: curva });
        });
        aparecer(titulo[3], 7550);
        aparecer(titulo[4], 7750);

        /* 6. Se abre el sitio */
        en(9300, function () { cerrar(false); });
    }
})();
