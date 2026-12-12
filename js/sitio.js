/* =========================================================
   BYFOOGLESFRAMES — EFECTOS
   Todo liviano: sin librerías externas. Cada bloque revisa
   si su elemento existe, así sirve para todas las páginas.
   ========================================================= */

const menosMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const conMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- 1. Bokeh: luces desenfocadas flotando en el hero ---------- */
(function bokeh() {
    const canvas = document.querySelector('.hero-particulas');
    if (!canvas || menosMovimiento) return;
    const ctx = canvas.getContext('2d');
    const hero = canvas.parentElement;
    const colores = ['150, 160, 255', '120, 92, 240', '72, 62, 214', '214, 220, 255'];
    let ancho, alto, luces = [], visible = true, animando = false;
    const mouse = { x: -9999, y: -9999 };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function preparar() {
        ancho = hero.clientWidth;
        alto = hero.clientHeight;
        canvas.width = ancho * dpr;
        canvas.height = alto * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        // Menos luces en pantallas chicas para cuidar la batería
        const cantidad = Math.round(Math.min(38, (ancho * alto) / 32000));
        luces = Array.from({ length: cantidad }, () => ({
            x: Math.random() * ancho,
            y: Math.random() * alto,
            vx: (Math.random() - 0.5) * 0.25,
            vy: -Math.random() * 0.3 - 0.05,
            r: Math.random() * 26 + 6,
            a: Math.random() * 0.22 + 0.06,
            c: colores[Math.floor(Math.random() * colores.length)]
        }));
    }

    function dibujar() {
        if (!visible) { animando = false; return; }
        ctx.clearRect(0, 0, ancho, alto);
        for (const l of luces) {
            l.x += l.vx; l.y += l.vy;
            if (l.y < -l.r) { l.y = alto + l.r; l.x = Math.random() * ancho; }
            if (l.x < -l.r) l.x = ancho + l.r;
            if (l.x > ancho + l.r) l.x = -l.r;

            // El mouse aparta suavemente las luces
            const dx = l.x - mouse.x, dy = l.y - mouse.y;
            const d = Math.hypot(dx, dy);
            if (d < 150 && d > 0) { l.x += dx / d * 1.4; l.y += dy / d * 1.4; }

            const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
            g.addColorStop(0, `rgba(${l.c}, ${l.a})`);
            g.addColorStop(0.7, `rgba(${l.c}, ${l.a * 0.6})`);
            g.addColorStop(1, `rgba(${l.c}, 0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
            ctx.fill();
        }
        requestAnimationFrame(dibujar);
    }

    function arrancar() {
        if (!animando && visible) { animando = true; requestAnimationFrame(dibujar); }
    }

    // Solo se anima si el hero está en pantalla y la pestaña está activa
    new IntersectionObserver(([e]) => { visible = e.isIntersecting && !document.hidden; arrancar(); }).observe(hero);
    document.addEventListener('visibilitychange', () => { visible = !document.hidden; arrancar(); });

    hero.addEventListener('pointermove', e => {
        const r = hero.getBoundingClientRect();
        mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });

    let espera, anchoPrevio = window.innerWidth;
    window.addEventListener('resize', () => {
        // En el celular la barra del navegador cambia el alto al bajar: solo se recalcula si cambia el ancho
        if (window.innerWidth === anchoPrevio) return;
        anchoPrevio = window.innerWidth;
        clearTimeout(espera); espera = setTimeout(preparar, 200);
    });
    preparar();
    arrancar();
})();

/* ---------- 2. Fotos de fondo del hero que se van alternando ---------- */
(function fondoHero() {
    const contenedor = document.querySelector('.hero-fotos');
    const capas = [...document.querySelectorAll('.hero-fotos > div')];
    if (!capas.length) return;
    // La primera ya viene en el HTML; las demás se piden recién cuando cargó la página
    const cargar = c => {
        if (!c.dataset.fondo) return;
        c.querySelector('.fondo').style.backgroundImage = `url('${c.dataset.fondo}')`;
        c.querySelector('.sujeto').style.backgroundImage = `url('${c.dataset.sujeto}')`;
        delete c.dataset.fondo; delete c.dataset.sujeto;
    };
    requestAnimationFrame(() => capas[0].classList.add('activa'));
    if (menosMovimiento) return;

    // Paralaje: el sujeto sigue al mouse y el fondo va al revés, con suavizado
    const hero = contenedor.closest('.hero');
    let ox = 0, oy = 0, x = 0, y = 0, corriendo = false;
    const mover = () => {
        x += (ox - x) * 0.06; y += (oy - y) * 0.06;
        contenedor.style.setProperty('--px', x.toFixed(3));
        contenedor.style.setProperty('--py', y.toFixed(3));
        if (Math.abs(ox - x) > 0.001 || Math.abs(oy - y) > 0.001) requestAnimationFrame(mover);
        else corriendo = false;
    };
    const empujar = () => { if (!corriendo) { corriendo = true; requestAnimationFrame(mover); } };
    hero.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const r = hero.getBoundingClientRect();
        ox = (e.clientX - r.left) / r.width * 2 - 1;
        oy = (e.clientY - r.top) / r.height * 2 - 1;
        empujar();
    });
    hero.addEventListener('pointerleave', () => { ox = oy = 0; empujar(); });
    // Al bajar, el fondo se queda más atrás que el sujeto
    window.addEventListener('scroll', () => {
        if (scrollY < innerHeight * 1.2) contenedor.style.setProperty('--sy', scrollY.toFixed(0));
    }, { passive: true });

    if (capas.length < 2) return;
    let i = 0;
    window.addEventListener('load', () => {
        cargar(capas[1]);
        setInterval(() => {
            if (document.hidden) return;
            capas[i].classList.remove('activa');
            i = (i + 1) % capas.length;
            cargar(capas[i]);
            cargar(capas[(i + 1) % capas.length]);
            capas[i].classList.add('activa');
        }, 6500);
    });
})();

/* ---------- 3. Texto que se escribe solo ---------- */
(function maquinaDeEscribir() {
    const el = document.querySelector('.escribe');
    if (!el || menosMovimiento) return;
    const palabras = el.dataset.palabras.split('|');
    let i = 0, letras = palabras[0].length, borrando = true;

    function paso() {
        if (borrando) {
            if (letras > 0) { el.textContent = palabras[i].slice(0, --letras); return setTimeout(paso, 35); }
            borrando = false;
            i = (i + 1) % palabras.length;
            return setTimeout(paso, 250);
        }
        if (letras < palabras[i].length) { el.textContent = palabras[i].slice(0, ++letras); return setTimeout(paso, 70); }
        borrando = true;
        setTimeout(paso, 2200);
    }
    setTimeout(paso, 2600);
})();

/* ---------- 4. Barra de progreso, navbar y luz del cursor ---------- */
(function scroll() {
    const nav = document.querySelector('.nav');
    const raiz = document.documentElement;
    let pendiente = false;

    function actualizar() {
        pendiente = false;
        const max = raiz.scrollHeight - innerHeight;
        raiz.style.setProperty('--avance', max > 0 ? scrollY / max : 0);
        if (nav) nav.classList.toggle('scrolleado', scrollY > 30);
    }
    window.addEventListener('scroll', () => { if (!pendiente) { pendiente = true; requestAnimationFrame(actualizar); } }, { passive: true });
    actualizar();

    const luz = document.querySelector('.luz-cursor');
    if (luz && conMouse && !menosMovimiento) {
        window.addEventListener('pointermove', e => {
            luz.style.setProperty('--cx', e.clientX + 'px');
            luz.style.setProperty('--cy', e.clientY + 'px');
        }, { passive: true });
    }
})();

/* ---------- 5. Aparición al hacer scroll ---------- */
(function apariciones() {
    const elementos = document.querySelectorAll('.aparecer');
    if (!('IntersectionObserver' in window) || menosMovimiento) {
        elementos.forEach(el => el.classList.add('visible'));
        return;
    }
    // Retraso escalonado entre hermanos para efecto "cascada"
    elementos.forEach(el => {
        const hermanos = [...el.parentElement.children].filter(h => h.classList.contains('aparecer'));
        el.style.setProperty('--retraso', Math.min(hermanos.indexOf(el), 6) * 0.07 + 's');
    });
    const obs = new IntersectionObserver(entradas => {
        entradas.forEach(e => {
            if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); }
        });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    elementos.forEach(el => obs.observe(el));
})();

/* ---------- 6. Foco de luz en tarjetas y botones magnéticos ---------- */
if (conMouse && !menosMovimiento) {
    document.querySelectorAll('.foco').forEach(card => {
        card.addEventListener('pointermove', e => {
            const r = card.getBoundingClientRect();
            card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
            card.style.setProperty('--my', (e.clientY - r.top) + 'px');
        });
    });
    document.querySelectorAll('.magnetico').forEach(btn => {
        btn.addEventListener('pointermove', e => {
            const r = btn.getBoundingClientRect();
            const x = e.clientX - r.left - r.width / 2;
            const y = e.clientY - r.top - r.height / 2;
            btn.style.transform = `translate(${x * 0.18}px, ${y * 0.3}px)`;
        });
        btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
    });
}

/* ---------- 7. Menú de celular ---------- */
const navBoton = document.querySelector('.nav-boton');
const navLinks = document.getElementById('menu');
function cerrarMenu() {
    if (!navBoton) return;
    navLinks.classList.remove('abierto');
    navBoton.setAttribute('aria-expanded', 'false');
    navBoton.setAttribute('aria-label', 'Abrir menú');
}
if (navBoton && navLinks) {
    navBoton.addEventListener('click', () => {
        const abierto = navLinks.classList.toggle('abierto');
        navBoton.setAttribute('aria-expanded', String(abierto));
        navBoton.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
    });
    navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', cerrarMenu));
    document.addEventListener('click', e => { if (!e.target.closest('.nav')) cerrarMenu(); });

    /* Resalta en el menú la sección que se está viendo (solo en la portada) */
    const enlaces = [...navLinks.querySelectorAll('a[href^="#"]')];
    if (enlaces.length && 'IntersectionObserver' in window) {
        const obs = new IntersectionObserver(entradas => {
            entradas.forEach(e => {
                if (!e.isIntersecting) return;
                enlaces.forEach(a => a.classList.toggle('activo', a.getAttribute('href') === '#' + e.target.id));
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        enlaces.forEach(a => { const s = document.querySelector(a.getAttribute('href')); if (s) obs.observe(s); });
    }
}

/* ---------- 8. Visor de fotos con flechas, teclado y deslizar ---------- */
(function visor() {
    const visor = document.querySelector('.visor');
    if (!visor) return;
    const img = visor.querySelector('.visor-img');
    const contador = visor.querySelector('.visor-contador');
    const cargando = visor.querySelector('.visor-cargando');
    const fotos = [...document.querySelectorAll('.galeria img')];
    let actual = 0, origen = null;

    function precargar(i) {
        const f = fotos[(i + fotos.length) % fotos.length];
        if (f && f.dataset.grande) { const p = new Image(); p.src = f.dataset.grande; }
    }
    function mostrar(i) {
        actual = (i + fotos.length) % fotos.length;
        const f = fotos[actual];
        // Mientras baja la versión grande se ve la chica (que ya está en caché)
        img.src = f.currentSrc || f.src;
        img.alt = f.alt;
        cargando.hidden = !f.dataset.grande;
        if (f.dataset.grande) {
            const grande = new Image();
            grande.onload = grande.onerror = () => {
                if (fotos[actual] !== f) return;
                if (grande.naturalWidth) img.src = grande.src;
                cargando.hidden = true;
            };
            grande.src = f.dataset.grande;
        }
        contador.textContent = `${actual + 1} / ${fotos.length}`;
        img.style.animation = 'none'; img.offsetHeight; img.style.animation = '';
        precargar(actual + 1);
    }
    function abrir(i) {
        origen = document.activeElement;
        mostrar(i);
        visor.hidden = false;
        document.body.style.overflow = 'hidden';
        visor.querySelector('.visor-cerrar').focus({ preventScroll: true });
    }
    function cerrar() {
        if (visor.hidden) return;
        visor.hidden = true;
        document.body.style.overflow = '';
        if (origen) origen.focus({ preventScroll: true });
    }

    fotos.forEach((f, i) => {
        f.addEventListener('click', () => abrir(i));
        // También se abren con el teclado (Tab + Enter)
        f.tabIndex = 0;
        f.setAttribute('role', 'button');
        f.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(i); } });
    });
    visor.querySelector('.visor-cerrar').addEventListener('click', cerrar);
    visor.querySelector('.anterior').addEventListener('click', () => mostrar(actual - 1));
    visor.querySelector('.siguiente').addEventListener('click', () => mostrar(actual + 1));
    visor.addEventListener('click', e => { if (e.target === visor) cerrar(); });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') { cerrar(); cerrarMenu(); }
        if (visor.hidden) return;
        if (e.key === 'ArrowLeft') mostrar(actual - 1);
        if (e.key === 'ArrowRight') mostrar(actual + 1);
    });
    let inicioX = null, inicioY = null;
    visor.addEventListener('touchstart', e => { inicioX = e.touches[0].clientX; inicioY = e.touches[0].clientY; }, { passive: true });
    visor.addEventListener('touchend', e => {
        if (inicioX === null) return;
        const dx = e.changedTouches[0].clientX - inicioX;
        const dy = e.changedTouches[0].clientY - inicioY;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) mostrar(actual + (dx < 0 ? 1 : -1));
        else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) cerrar();   // deslizar hacia abajo cierra
        inicioX = inicioY = null;
    });
})();

/* ---------- 9. Fondos animados de las tarjetas de categorías ----------
   Cada tarjeta con data-fx tiene un canvas encima de la foto:
   social (luces de boliche y destellos), estudio (softbox, polvo y flash),
   street (puntos de autoenfoque), urbano (estelas de autos y ventanas),
   paisaje (pájaros y viento) y astro (estrellas y fugaces).
   Solo se anima la tarjeta que está en pantalla.
   En las páginas de cada categoría y sus álbumes (<body data-fx="...">)
   el mismo efecto ocupa todo el fondo de la página. */
(function fondosTarjetas() {
    const tarjetas = [...document.querySelectorAll('.tarjeta[data-fx]')];
    const fxPagina = document.body.dataset.fx;
    if ((!tarjetas.length && !fxPagina) || menosMovimiento || !window.ResizeObserver) return;
    const DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    const azar = (a, b) => a + Math.random() * (b - a);
    const TAU = Math.PI * 2;

    const EFECTOS = {
        social: {
            iniciar: (w, h) => ({
                haces: [0.12, 0.38, 0.62, 0.88].map((x, i) => ({
                    x: x * w, fase: azar(0, TAU), vel: azar(0.35, 0.7),
                    color: ['150, 120, 255', '90, 130, 255', '200, 120, 255', '120, 200, 255'][i]
                })),
                chispas: Array.from({ length: Math.round(w * h / 6000) }, () => ({
                    x: azar(0, w), y: azar(0, h), r: azar(1.5, 3.5), fase: azar(0, TAU), vel: azar(1.5, 3.5)
                }))
            }),
            dibujar(ctx, w, h, s, dt, t) {
                ctx.globalCompositeOperation = 'lighter';
                const largo = h * 1.5;
                for (const b of s.haces) {
                    const ang = Math.PI / 2 + Math.sin(t * b.vel + b.fase) * 0.65;
                    const abre = 0.11;
                    const g = ctx.createLinearGradient(b.x, -10, b.x + Math.cos(ang) * largo, Math.sin(ang) * largo);
                    g.addColorStop(0, `rgba(${b.color}, 0.2)`);
                    g.addColorStop(1, `rgba(${b.color}, 0)`);
                    ctx.fillStyle = g;
                    ctx.beginPath();
                    ctx.moveTo(b.x, -10);
                    ctx.lineTo(b.x + Math.cos(ang - abre) * largo, Math.sin(ang - abre) * largo);
                    ctx.lineTo(b.x + Math.cos(ang + abre) * largo, Math.sin(ang + abre) * largo);
                    ctx.fill();
                }
                for (const c of s.chispas) {
                    c.y += dt * 6; if (c.y > h + 5) { c.y = -5; c.x = azar(0, w); }
                    const a = Math.pow(Math.max(0, Math.sin(t * c.vel + c.fase)), 8);
                    if (a < 0.02) continue;
                    ctx.strokeStyle = `rgba(235, 228, 255, ${a * 0.9})`;
                    ctx.lineWidth = 1;
                    const r = c.r * (0.6 + a);
                    ctx.beginPath();
                    ctx.moveTo(c.x - r * 2, c.y); ctx.lineTo(c.x + r * 2, c.y);
                    ctx.moveTo(c.x, c.y - r * 2); ctx.lineTo(c.x, c.y + r * 2);
                    ctx.stroke();
                }
                ctx.globalCompositeOperation = 'source-over';
            }
        },

        estudio: {
            iniciar: (w, h) => ({
                polvo: Array.from({ length: 40 }, () => ({ x: azar(0, w), y: azar(0, h), vx: azar(-6, 6), vy: azar(-4, 4), r: azar(0.6, 1.6) })),
                flash: 0, fx: 0, fy: 0, proximo: azar(1.5, 3)
            }),
            dibujar(ctx, w, h, s, dt, t) {
                ctx.globalCompositeOperation = 'lighter';
                // Dos softbox desde arriba, respirando suave
                [[0.05, 0.25], [0.95, 0.75]].forEach(([desde, hacia], i) => {
                    const pulso = 0.16 + Math.sin(t * 0.6 + i * 2) * 0.04;
                    const x0 = desde * w, x1 = hacia * w;
                    const g = ctx.createLinearGradient(x0, 0, x1, h);
                    g.addColorStop(0, `rgba(200, 205, 255, ${pulso})`);
                    g.addColorStop(1, 'rgba(200, 205, 255, 0)');
                    ctx.fillStyle = g;
                    ctx.beginPath();
                    ctx.moveTo(x0 - w * 0.08, -5); ctx.lineTo(x0 + w * 0.08, -5);
                    ctx.lineTo(x1 + w * 0.22, h); ctx.lineTo(x1 - w * 0.22, h);
                    ctx.fill();
                });
                // Polvo flotando en la luz
                for (const p of s.polvo) {
                    p.vx += azar(-8, 8) * dt; p.vy += azar(-8, 8) * dt;
                    p.vx *= 0.99; p.vy *= 0.99;
                    p.x = (p.x + p.vx * dt + w) % w; p.y = (p.y + p.vy * dt + h) % h;
                    ctx.fillStyle = `rgba(230, 230, 255, ${0.35 + Math.sin(t * 2 + p.x) * 0.2})`;
                    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
                }
                // Disparo de flash cada tanto
                s.proximo -= dt;
                if (s.proximo <= 0) {
                    s.flash = 1; s.proximo = azar(3, 6);
                    s.fx = Math.random() < 0.5 ? w * 0.1 : w * 0.9; s.fy = h * 0.12;
                }
                if (s.flash > 0.01) {
                    ctx.fillStyle = `rgba(235, 238, 255, ${s.flash * 0.18})`;
                    ctx.fillRect(0, 0, w, h);
                    const g = ctx.createRadialGradient(s.fx, s.fy, 0, s.fx, s.fy, w * 0.5);
                    g.addColorStop(0, `rgba(255, 255, 255, ${s.flash * 0.6})`);
                    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
                    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
                    s.flash *= Math.exp(-dt * 7);
                }
                ctx.globalCompositeOperation = 'source-over';
            }
        },

        street: {
            iniciar: (w, h) => ({ puntos: [], proximo: 0.3, faro: azar(-0.5, 0) }),
            dibujar(ctx, w, h, s, dt, t) {
                // Puntos de autoenfoque: buscan, se fijan y se van
                s.proximo -= dt;
                if (s.proximo <= 0 && s.puntos.length < 3) {
                    s.puntos.push({ x: azar(0.12, 0.88) * w, y: azar(0.08, 0.4) * h, lado: azar(22, 34), vida: 0 });
                    s.proximo = azar(0.7, 1.4);
                }
                s.puntos = s.puntos.filter(p => (p.vida += dt) < 1.8);
                for (const p of s.puntos) {
                    const busca = Math.min(p.vida / 0.35, 1);
                    const fijo = p.vida > 0.35;
                    const a = p.vida > 1.4 ? (1.8 - p.vida) / 0.4 : 1;
                    const l = p.lado * (1.7 - 0.7 * busca);
                    const tic = fijo ? 0 : Math.sin(p.vida * 60) * 1.5;
                    ctx.strokeStyle = fijo ? `rgba(186, 140, 255, ${a})` : `rgba(240, 240, 255, ${a * 0.6})`;
                    ctx.lineWidth = fijo ? 2 : 1.2;
                    const x = p.x - l / 2 + tic, y = p.y - l / 2, e = l * 0.3;
                    ctx.beginPath();
                    ctx.moveTo(x, y + e); ctx.lineTo(x, y); ctx.lineTo(x + e, y);
                    ctx.moveTo(x + l - e, y); ctx.lineTo(x + l, y); ctx.lineTo(x + l, y + e);
                    ctx.moveTo(x + l, y + l - e); ctx.lineTo(x + l, y + l); ctx.lineTo(x + l - e, y + l);
                    ctx.moveTo(x + e, y + l); ctx.lineTo(x, y + l); ctx.lineTo(x, y + l - e);
                    ctx.stroke();
                    if (fijo) {
                        ctx.fillStyle = `rgba(186, 140, 255, ${a})`;
                        ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, TAU); ctx.fill();
                    }
                }
                // Un faro que pasa por la calle, lento
                s.faro += dt * 0.08; if (s.faro > 1.5) s.faro = -0.5;
                ctx.globalCompositeOperation = 'lighter';
                const g = ctx.createRadialGradient(s.faro * w, h * 0.35, 0, s.faro * w, h * 0.35, w * 0.35);
                g.addColorStop(0, 'rgba(140, 160, 255, 0.16)');
                g.addColorStop(1, 'rgba(140, 160, 255, 0)');
                ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
                ctx.globalCompositeOperation = 'source-over';
            }
        },

        urbano: {
            iniciar: (w, h) => ({
                estelas: [],
                proximo: 0,
                ventanas: Array.from({ length: Math.round(w / 22) }, () => ({
                    x: azar(0, w), y: azar(0.05, 0.3) * h, prendida: Math.random() < 0.6, cambio: azar(1, 8)
                }))
            }),
            dibujar(ctx, w, h, s, dt, t) {
                ctx.globalCompositeOperation = 'lighter';
                // Ventanas de edificios que se prenden y apagan
                for (const v of s.ventanas) {
                    v.cambio -= dt;
                    if (v.cambio <= 0) { v.prendida = !v.prendida; v.cambio = azar(2, 10); }
                    if (!v.prendida) continue;
                    ctx.fillStyle = 'rgba(190, 190, 255, 0.35)';
                    ctx.fillRect(v.x, v.y, 3, 4);
                }
                // Estelas de autos (larga exposición)
                s.proximo -= dt;
                if (s.proximo <= 0) {
                    const derecha = Math.random() < 0.5;
                    s.estelas.push({
                        x: derecha ? -250 : w + 250, y: azar(0.26, 0.46) * h, v: (derecha ? 1 : -1) * azar(160, 300),
                        largo: azar(120, 240), color: derecha ? '200, 215, 255' : '180, 110, 255'
                    });
                    s.proximo = azar(0.35, 0.9);
                }
                s.estelas = s.estelas.filter(e => (e.x += e.v * dt) > -300 && e.x < w + 300);
                for (const e of s.estelas) {
                    const cola = e.x - Math.sign(e.v) * e.largo;
                    const g = ctx.createLinearGradient(cola, 0, e.x, 0);
                    g.addColorStop(0, `rgba(${e.color}, 0)`);
                    g.addColorStop(1, `rgba(${e.color}, 0.8)`);
                    ctx.strokeStyle = g;
                    ctx.lineCap = 'round';
                    ctx.lineWidth = 5; ctx.globalAlpha = 0.25;
                    ctx.beginPath(); ctx.moveTo(cola, e.y); ctx.lineTo(e.x, e.y); ctx.stroke();
                    ctx.lineWidth = 1.6; ctx.globalAlpha = 1;
                    ctx.beginPath(); ctx.moveTo(cola, e.y); ctx.lineTo(e.x, e.y); ctx.stroke();
                }
                ctx.globalCompositeOperation = 'source-over';
            }
        },

        paisaje: {
            iniciar: (w, h) => ({ bandadas: [], proximo: 0.5, vientos: [], proximoViento: 0 }),
            dibujar(ctx, w, h, s, dt, t) {
                // Viento: líneas finas que cruzan ondulando
                s.proximoViento -= dt;
                if (s.proximoViento <= 0) {
                    // Algunas ráfagas soplan al revés (de derecha a izquierda)
                    const d = Math.random() < 0.35 ? -1 : 1, largo = azar(120, 220);
                    s.vientos.push({ x: d > 0 ? -largo : w, y: azar(0.06, 0.42) * h, v: d * azar(90, 150), largo, fase: azar(0, TAU) });
                    s.proximoViento = azar(0.45, 1);
                }
                s.vientos = s.vientos.filter(v => (v.x += v.v * dt) < w + 50 && v.x + v.largo > -50);
                ctx.lineWidth = 1;
                for (const v of s.vientos) {
                    ctx.beginPath();
                    for (let i = 0; i <= 20; i++) {
                        const k = i / 20, x = v.x + k * v.largo;
                        const y = v.y + Math.sin(x / 45 + t * 1.5 + v.fase) * 7;
                        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
                    }
                    const g = ctx.createLinearGradient(v.x, 0, v.x + v.largo, 0);
                    g.addColorStop(0, 'rgba(225, 230, 255, 0)');
                    g.addColorStop(0.5, 'rgba(225, 230, 255, 0.32)');
                    g.addColorStop(1, 'rgba(225, 230, 255, 0)');
                    ctx.strokeStyle = g; ctx.stroke();
                }
                // Bandadas de pájaros que cruzan aleteando
                s.proximo -= dt;
                if (s.proximo <= 0 && s.bandadas.length < 3) {
                    // Algunas bandadas vuelan al revés (de derecha a izquierda)
                    const n = Math.round(azar(4, 9)), y = azar(0.12, 0.45) * h, escala = azar(0.7, 1.2);
                    const d = Math.random() < 0.35 ? -1 : 1;
                    s.bandadas.push({
                        x: d > 0 ? -80 : w + 80, y, v: d * azar(45, 75), escala,
                        pajaros: Array.from({ length: n }, (_, i) => ({
                            dx: -d * i * azar(16, 26) * escala, dy: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * azar(8, 14) * escala, fase: azar(0, TAU)
                        }))
                    });
                    s.proximo = azar(3, 6);
                }
                s.bandadas = s.bandadas.filter(b => (b.x += b.v * dt) < w + 260 && b.x > -260);
                ctx.strokeStyle = 'rgba(235, 235, 255, 0.75)';
                ctx.lineWidth = 1.5; ctx.lineCap = 'round';
                for (const b of s.bandadas) {
                    for (const p of b.pajaros) {
                        const x = b.x + p.dx, y = b.y + p.dy + Math.sin(t * 0.8 + p.fase) * 4 - (b.v > 0 ? b.x / w : 1 - b.x / w) * 30;
                        const ala = 7 * b.escala, aleteo = Math.sin(t * 9 + p.fase) * ala * 0.8;
                        ctx.beginPath();
                        ctx.moveTo(x - ala, y - aleteo);
                        ctx.quadraticCurveTo(x - ala * 0.4, y - aleteo * 0.2 - 2, x, y);
                        ctx.quadraticCurveTo(x + ala * 0.4, y - aleteo * 0.2 - 2, x + ala, y - aleteo);
                        ctx.stroke();
                    }
                }
            }
        },

        astro: {
            iniciar: (w, h) => ({
                estrellas: Array.from({ length: Math.round(w * h / 1800) }, () => ({
                    x: azar(0, w), y: azar(0, h), r: Math.random() < 0.9 ? azar(0.4, 1) : azar(1.2, 1.8), fase: azar(0, TAU), vel: azar(0.8, 2.5)
                })),
                fugaces: [], proximo: 1
            }),
            dibujar(ctx, w, h, s, dt, t) {
                for (const e of s.estrellas) {
                    const a = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * e.vel + e.fase));
                    ctx.fillStyle = `rgba(230, 232, 255, ${a})`;
                    ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, TAU); ctx.fill();
                }
                s.proximo -= dt;
                if (s.proximo <= 0) {
                    const ang = azar(0.35, 0.7) * Math.PI;   // de arriba a la derecha hacia abajo a la izquierda
                    s.fugaces.push({ x: azar(0.3, 1.1) * w, y: azar(-0.1, 0.35) * h, vx: Math.cos(ang) * -1, vy: Math.sin(ang), v: azar(500, 800), vida: 0, dura: azar(0.6, 1) });
                    s.proximo = azar(1.8, 4.5);
                }
                s.fugaces = s.fugaces.filter(f => (f.vida += dt) < f.dura);
                ctx.globalCompositeOperation = 'lighter';
                ctx.lineCap = 'round';
                for (const f of s.fugaces) {
                    f.x += f.vx * f.v * dt; f.y += f.vy * f.v * dt;
                    const a = Math.sin(Math.PI * f.vida / f.dura);
                    const cx = f.x - f.vx * 140, cy = f.y - f.vy * 140;
                    const g = ctx.createLinearGradient(cx, cy, f.x, f.y);
                    g.addColorStop(0, 'rgba(170, 160, 255, 0)');
                    g.addColorStop(1, `rgba(245, 245, 255, ${a})`);
                    ctx.strokeStyle = g; ctx.lineWidth = 1.8;
                    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(f.x, f.y); ctx.stroke();
                }
                ctx.globalCompositeOperation = 'source-over';
            }
        }
    };

    const activas = new Set();
    let corriendo = false, previo = 0;

    tarjetas.forEach(t => {
        const fx = EFECTOS[t.dataset.fx];
        const foto = t.querySelector('.tarjeta-foto');
        if (!fx || !foto) return;
        const canvas = document.createElement('canvas');
        canvas.className = 'tarjeta-fx';
        canvas.setAttribute('aria-hidden', 'true');
        foto.after(canvas);
        const item = { ctx: canvas.getContext('2d'), fx, w: 0, h: 0, s: null };
        new ResizeObserver(() => {
            const w = t.clientWidth, h = t.clientHeight;
            if (!w || !h || (w === item.w && h === item.h)) return;
            item.w = w; item.h = h;
            canvas.width = Math.round(w * DPR); canvas.height = Math.round(h * DPR);
            item.ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
            item.s = fx.iniciar(w, h);
        }).observe(t);
        new IntersectionObserver(([e]) => {
            e.isIntersecting ? activas.add(item) : activas.delete(item);
            arrancar();
        }, { rootMargin: '80px' }).observe(t);
    });

    // Fondo de página completo
    if (fxPagina && EFECTOS[fxPagina]) {
        const canvas = document.createElement('canvas');
        canvas.className = 'fondo-fx';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.prepend(canvas);
        const item = { ctx: canvas.getContext('2d'), fx: EFECTOS[fxPagina], w: 0, h: 0, s: null };
        const medir = () => {
            const w = window.innerWidth, h = window.innerHeight;
            // En el celular la barra del navegador cambia el alto al bajar: no se reinicia por eso
            if (w === item.w && Math.abs(h - item.h) < 160) return;
            item.w = w; item.h = h;
            canvas.width = Math.round(w * DPR); canvas.height = Math.round(h * DPR);
            item.ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
            item.s = item.fx.iniciar(w, h);
        };
        medir();
        window.addEventListener('resize', medir);
        activas.add(item);
        arrancar();
    }

    function cuadro(ahora) {
        if (!activas.size || document.hidden) { corriendo = false; return; }
        const dt = previo ? Math.min((ahora - previo) / 1000, 0.05) : 0.016;
        previo = ahora;
        for (const it of activas) {
            if (!it.s) continue;
            it.ctx.clearRect(0, 0, it.w, it.h);
            it.fx.dibujar(it.ctx, it.w, it.h, it.s, dt, ahora / 1000);
        }
        requestAnimationFrame(cuadro);
    }
    function arrancar() {
        if (corriendo || !activas.size || document.hidden) return;
        corriendo = true; previo = 0;
        requestAnimationFrame(cuadro);
    }
    document.addEventListener('visibilitychange', arrancar);
})();
