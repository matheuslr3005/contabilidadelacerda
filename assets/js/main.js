/* ==========================================================
   Lacerda Contabilidade — interações
   Vanilla JS, sem dependências.
   ========================================================== */
(() => {
  'use strict';

  const WA_NUMBER = '5551992478138';
  const WA_DEFAULT = 'Olá, tudo bem? Gostaria de falar com o contador Alex!';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  const waUrl = (text = WA_DEFAULT) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
  const track = (name, params = {}) => { try { window.gtag && window.gtag('event', name, params); } catch (_) {} };

  /* ---------- links de WhatsApp + rastreamento ---------- */
  $$('[data-wa]').forEach(a => {
    a.href = waUrl();
    a.target = '_blank';
    a.rel = 'noopener';
  });
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-track]');
    if (el) track(el.dataset.track, { where: el.dataset.where || 'site' });
  });

  /* ---------- ano no rodapé ---------- */
  const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- navegação ---------- */
  const nav = $('#nav');
  const burger = $('.burger');
  const progress = $('.progress i');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  $$('#menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  const sections = $$('main section[id]');
  const links = $$('#menu a[href^="#"]');
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('scrolled', y > 24);
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? clamp(y / max, 0, 1) : 0})`;
    let current = '';
    sections.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .4) current = s.id; });
    links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + current));
  };

  /* ---------- palavras: split para títulos ---------- */
  const splitWords = root => {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(' '); return; }
            const w = document.createElement('span'); w.className = 'w';
            const inner = document.createElement('span'); inner.textContent = part; inner.style.setProperty('--i', i++);
            w.append(inner); frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(root);
  };
  $$('[data-split]').forEach(splitWords);

  /* ---------- scrub: palavras acendem conforme a rolagem ---------- */
  const scrubs = $$('[data-scrub]').map(el => {
    const words = [];
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(p => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.append(' '); return; }
          const s = document.createElement('span'); s.className = 'sw'; s.textContent = p; words.push(s); frag.append(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(el);
    return { el, words, start: +(el.dataset.scrubStart || .85), end: +(el.dataset.scrubEnd || .4) };
  });
  const updateScrub = () => {
    scrubs.forEach(({ el, words, start, end }) => {
      if (reduce) { words.forEach(w => w.classList.add('lit')); return; }
      const r = el.getBoundingClientRect();
      const top = r.top / innerHeight;
      const p = clamp((start - top) / (start - end), 0, 1);
      const n = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('lit', i < n));
    });
  };

  /* ---------- reveal ---------- */
  const revealTargets = $$('.rv, [data-split]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { threshold: .14, rootMargin: '0px 0px -6% 0px' });
    revealTargets.forEach(el => io.observe(el));
  } else revealTargets.forEach(el => el.classList.add('in'));

  /* ---------- contadores ---------- */
  const fmt = new Intl.NumberFormat('pt-BR');
  const ease = t => 1 - Math.pow(1 - t, 4);
  const runCount = el => {
    const to = +el.dataset.count, from = +(el.dataset.from || 0), plain = 'plain' in el.dataset;
    const show = v => el.textContent = plain ? Math.round(v) : fmt.format(Math.round(v));
    if (reduce) return show(to);
    const dur = 2200, t0 = performance.now();
    const tick = now => {
      const t = clamp((now - t0) / dur, 0, 1);
      show(lerp(from, to, ease(t)));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window) {
    const co = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { runCount(e.target); co.unobserve(e.target); } }), { threshold: .6 });
    $$('[data-count]').forEach(el => { el.textContent = el.dataset.plain !== undefined ? el.dataset.from : el.dataset.from; co.observe(el); });
  }

  /* ---------- parallax ---------- */
  const parallax = $$('[data-parallax]');
  const updateParallax = () => {
    if (reduce) return;
    parallax.forEach(el => {
      const host = el.parentElement.getBoundingClientRect();
      if (host.bottom < -100 || host.top > innerHeight + 100) return;
      const c = (host.top + host.height / 2 - innerHeight / 2) / innerHeight;
      el.style.transform = `translate3d(0,${(-c * 100 * parseFloat(el.dataset.parallax)).toFixed(1)}px,0)`;
    });
  };

  let ticking = false;
  const onFrame = () => { ticking = false; onScroll(); updateScrub(); updateParallax(); };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onFrame); } }, { passive: true });
  addEventListener('resize', onFrame);
  onFrame();

  /* ---------- marquee de clientes: duplica a faixa para loop contínuo ---------- */
  const mRow = $('.marquee__row');
  if (mRow) {
    const t = $('.marquee__track', mRow);
    const clone = t.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    $$('img', clone).forEach(i => { i.alt = ''; i.loading = 'lazy'; });
    mRow.append(clone);
  }

  /* ---------- pointer: brilho global, spotlight, magnético, tilt ---------- */
  const glow = $('.cursor-glow');
  if (finePointer && !reduce) {
    let gx = innerWidth / 2, gy = innerHeight / 2, tx = gx, ty = gy;
    addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; glow.classList.add('on'); }, { passive: true });
    document.addEventListener('mouseleave', () => glow.classList.remove('on'));
    const loop = () => { gx = lerp(gx, tx, .12); gy = lerp(gy, ty, .12); glow.style.transform = `translate3d(${gx}px,${gy}px,0)`; requestAnimationFrame(loop); };
    loop();

    // magnético
    $$('.magnetic').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .22}px,${(e.clientY - r.top - r.height / 2) * .35}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });

    // tilt do medalhão
    const medal = $('#medal'), hero = $('.hero');
    if (medal && hero) {
      hero.addEventListener('pointermove', e => {
        const r = medal.getBoundingClientRect();
        const dx = clamp((e.clientX - (r.left + r.width / 2)) / (innerWidth / 2), -1, 1);
        const dy = clamp((e.clientY - (r.top + r.height / 2)) / (innerHeight / 2), -1, 1);
        medal.classList.add('live');
        medal.style.setProperty('--ry', (dx * 11).toFixed(2) + 'deg');
        medal.style.setProperty('--rx', (-dy * 9).toFixed(2) + 'deg');
      });
      hero.addEventListener('pointerleave', () => { medal.classList.remove('live'); medal.style.setProperty('--rx', '0deg'); medal.style.setProperty('--ry', '0deg'); });
    }
  }
  // spotlight (também em toque, ao tocar)
  const spot = e => {
    const el = e.currentTarget, r = el.getBoundingClientRect();
    el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    el.style.setProperty('--my', (e.clientY - r.top) + 'px');
  };
  $$('[data-spot], .opt').forEach(el => el.addEventListener('pointermove', spot));

  /* ==========================================================
     Canvas do hero — números e símbolos contábeis flutuando
     ========================================================== */
  const canvas = $('#glyphs');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    const glyphs = '0123456789%R$+=−×÷'.split('');
    let W = 0, H = 0, dpr = 1, items = [], running = false, mouse = { x: -999, y: -999 };
    const hero = canvas.parentElement;

    const build = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = hero.clientWidth; H = hero.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(clamp((W * H) / 16000, 26, 90));
      items = Array.from({ length: n }, () => {
        const z = Math.random();
        return {
          x: Math.random() * W, y: Math.random() * H, z,
          s: 12 + z * 34, vy: -(.08 + z * .35), vx: (Math.random() - .5) * .08,
          a: .06 + z * .26, g: glyphs[(Math.random() * glyphs.length) | 0], ox: 0, oy: 0, rot: (Math.random() - .5) * .5,
          tw: Math.random() * Math.PI * 2
        };
      });
    };
    const draw = t => {
      ctx.clearRect(0, 0, W, H);
      for (const p of items) {
        if (!reduce) {
          p.x += p.vx; p.y += p.vy;
          if (p.y < -60) { p.y = H + 40; p.x = Math.random() * W; p.g = glyphs[(Math.random() * glyphs.length) | 0]; }
          const dx = p.x + p.ox - mouse.x, dy = p.y + p.oy - mouse.y, d2 = dx * dx + dy * dy, R = 190;
          if (d2 < R * R) { const d = Math.sqrt(d2) || 1, f = (1 - d / R) * 3.2; p.ox += (dx / d) * f; p.oy += (dy / d) * f; }
          p.ox *= .93; p.oy *= .93;
        }
        const tw = .75 + Math.sin(t / 1400 + p.tw) * .25;
        ctx.save();
        ctx.translate(p.x + p.ox, p.y + p.oy); ctx.rotate(p.rot);
        ctx.font = `${p.z > .55 ? 500 : 400} ${p.s}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = `rgba(217,183,114,${(p.a * tw).toFixed(3)})`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(p.g, 0, 0);
        ctx.restore();
      }
    };
    const loop = t => { if (!running) return; draw(t); requestAnimationFrame(loop); };
    build(); draw(0);
    if (!reduce) {
      new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !running) { running = true; requestAnimationFrame(loop); } else if (!v) running = false; }).observe(hero);
      hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
      hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
    }
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { build(); draw(0); }, 150); });
  }

  /* ==========================================================
     Serviços — explorador (abas no desktop, acordeão no mobile)
     ========================================================== */
  const svcRoot = $('.svc');
  if (svcRoot) {
    const items = $$('.svc__item', svcRoot);
    const panel = $('#svc-panel');
    const mq = matchMedia('(max-width: 900px)');
    const pIcon = $('.svc__icon use', panel), pTitle = $('.svc__title', panel), pDesc = $('.svc__desc', panel), pList = $('.svc__bullets', panel), pCta = $('.svc__cta', panel), pIn = $('.svc__panel-in', panel);
    let active = items[0];

    const fill = li => {
      const d = $('.svc__data', li);
      pIcon.setAttribute('href', '#' + d.dataset.icon);
      pTitle.textContent = $('h3', d).textContent;
      pDesc.textContent = $('p', d).textContent;
      pList.innerHTML = '';
      $$('li', d).forEach(x => { const l = document.createElement('li'); l.textContent = x.textContent; pList.append(l); });
      pCta.href = waUrl(`Olá, tudo bem? Vim pelo site e gostaria de conversar sobre o serviço de ${d.dataset.msg} com o contador Alex.`);
      pCta.dataset.where = 'servico_' + li.dataset.id;
      pIn.style.animation = 'none'; void pIn.offsetWidth; pIn.style.animation = '';
    };
    const place = li => { if (mq.matches) li.append(panel); else if (panel.parentElement !== svcRoot) svcRoot.append(panel); };
    const select = (li, focus) => {
      active = li;
      items.forEach(i => {
        const b = $('.svc__btn', i), on = i === li;
        b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
      });
      fill(li); place(li);
      if (focus) $('.svc__btn', li).focus();
    };
    items.forEach(li => {
      const b = $('.svc__btn', li);
      b.addEventListener('click', () => {
        select(li);
        if (mq.matches) setTimeout(() => li.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }), 60);
      });
      if (finePointer) b.addEventListener('mouseenter', () => { if (!mq.matches && active !== li) select(li); });
      b.addEventListener('keydown', e => {
        const i = items.indexOf(li);
        const go = n => { e.preventDefault(); select(items[(n + items.length) % items.length], true); };
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') go(i + 1);
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') go(i - 1);
        if (e.key === 'Home') go(0);
        if (e.key === 'End') go(items.length - 1);
      });
    });
    mq.addEventListener('change', () => place(active));
    select(items[0]);
    // atalho para outros blocos abrirem um serviço
    window.__openService = id => { const li = items.find(i => i.dataset.id === id); if (li) select(li); };
  }

  /* ==========================================================
     Diagnóstico (quiz)
     ========================================================== */
  const quiz = $('#quiz');
  if (quiz) {
    const SERVICES = {
      contabil: ['Contábil', 's-contabil'], fiscal: ['Fiscal', 's-fiscal'], trabalhista: ['Trabalhista (Depto. Pessoal)', 's-trabalhista'],
      ir: ['Imposto de Renda', 's-ir'], societario: ['Quadro Societário', 's-societario'], consultoria: ['Consultoria', 's-consultoria'],
      liberais: ['Assessoria a profissionais liberais', 's-liberais'], certificado: ['Certificado digital', 's-certificado'],
      abertura: ['Abertura de empresas', 's-abertura'], planejamento: ['Planejamento Tributário', 's-planejamento']
    };
    const QUESTIONS = [
      { q: 'Qual é o seu momento?', w: 2, opts: [
        { t: 'Quero abrir uma empresa', s: ['abertura', 'planejamento', 'certificado'] },
        { t: 'Já tenho empresa e busco um contador de confiança', s: ['contabil', 'fiscal', 'trabalhista'] },
        { t: 'Sou autônomo ou profissional liberal', s: ['liberais', 'ir', 'planejamento'] },
        { t: 'Preciso declarar o Imposto de Renda', s: ['ir', 'consultoria', 'certificado'] }
      ] },
      { q: 'O que mais tira o seu sono hoje?', w: 1, opts: [
        { t: 'Prazos, guias e burocracia', s: ['fiscal', 'contabil'] },
        { t: 'Pagar mais imposto do que o necessário', s: ['planejamento', 'consultoria'] },
        { t: 'Funcionários e folha de pagamento', s: ['trabalhista'] },
        { t: 'Sócios, contrato e estrutura da empresa', s: ['societario', 'consultoria'] },
        { t: 'Ainda não sei — quero orientação', s: ['consultoria'] }
      ] },
      { q: 'Para quando você precisa de apoio?', w: 0, opts: [
        { t: 'É urgente — o quanto antes', s: [], tag: 'com urgência' },
        { t: 'Nos próximos 30 dias', s: [], tag: 'nos próximos 30 dias' },
        { t: 'Estou só pesquisando por enquanto', s: [], tag: 'sem pressa, ainda pesquisando' }
      ] }
    ];
    const stage = $('.quiz__stage', quiz), back = $('.quiz__back', quiz), count = $('.quiz__count', quiz), bars = $$('.quiz__steps li', quiz);
    let step = 0, answers = [];

    const setBars = n => bars.forEach((b, i) => b.classList.toggle('on', i <= n));
    const renderQ = () => {
      const q = QUESTIONS[step];
      setBars(step);
      count.textContent = `Pergunta ${step + 1} de ${QUESTIONS.length}`;
      back.hidden = step === 0;
      stage.innerHTML = '';
      const wrap = document.createElement('div'); wrap.className = 'q';
      wrap.innerHTML = `<h3></h3><div class="opts ${q.opts.length % 2 ? 'opts--3' : ''}"></div>`;
      $('h3', wrap).textContent = q.q;
      const list = $('.opts', wrap);
      q.opts.forEach((o, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'opt';
        b.innerHTML = `<span class="opt__k">${String.fromCharCode(65 + i)}</span><span></span>`;
        b.lastChild.textContent = o.t;
        if (answers[step] === i) b.classList.add('sel');
        b.addEventListener('pointermove', spot);
        b.addEventListener('click', () => {
          answers[step] = i;
          $$('.opt', list).forEach(x => x.classList.remove('sel')); b.classList.add('sel');
          track('quiz_answer', { step: step + 1, option: o.t });
          setTimeout(() => { step++; step < QUESTIONS.length ? renderQ() : renderResult(); }, reduce ? 0 : 380);
        });
        list.append(b);
      });
      stage.append(wrap);
    };

    const renderResult = () => {
      setBars(QUESTIONS.length);
      count.textContent = 'Resultado';
      back.hidden = false;
      const score = {};
      QUESTIONS.forEach((q, i) => (q.opts[answers[i]]?.s || []).forEach((id, k) => { score[id] = (score[id] || 0) + q.w + (k === 0 ? .5 : 0); }));
      const top = Object.entries(score).sort((a, b) => b[1] - a[1]).slice(0, 3).map(e => e[0]);
      const [a1, a2, a3] = answers.map((a, i) => QUESTIONS[i].opts[a]);
      const names = top.map(id => SERVICES[id][0]);
      const msg = `Olá, tudo bem? Fiz o diagnóstico no site da Lacerda Contabilidade e gostaria de falar com o contador Alex.\n\n` +
        `• Meu momento: ${a1.t}\n• O que mais me preocupa: ${a2.t}\n• Preciso de apoio: ${a3.tag}\n\n` +
        `Serviços sugeridos: ${names.join(', ')}.`;
      track('quiz_complete', { services: names.join(' | ') });

      stage.innerHTML = '';
      const r = document.createElement('div'); r.className = 'res q';
      r.innerHTML = `
        <span class="res__tag"><svg class="ic"><use href="#i-check"/></svg>Seu ponto de partida</span>
        <h3>Já sabemos por onde <em>começar</em>.</h3>
        <p class="res__p"></p>
        <div class="res__list"></div>
        <div class="res__ctas">
          <a class="btn btn--gold btn--lg" target="_blank" rel="noopener" data-track="whatsapp_click" data-where="diagnostico"><svg class="ic ic--fill"><use href="#i-wa"/></svg>Enviar meu diagnóstico</a>
          <button class="linkbtn" type="button">Refazer diagnóstico</button>
        </div>`;
      $('.res__p', r).textContent = `Com base nas suas respostas, estes são os serviços que mais combinam com você (${a3.tag}). Envie o resultado ao contador e já comece a conversa com tudo preenchido.`;
      const list = $('.res__list', r);
      top.forEach((id, i) => {
        const el = document.createElement('div'); el.className = 'res__item'; el.style.setProperty('--i', i);
        el.innerHTML = `<svg class="ic"><use href="#${SERVICES[id][1]}"/></svg><b></b><a href="#servicos">Ver detalhes <svg class="ic"><use href="#i-arrow"/></svg></a>`;
        $('b', el).textContent = SERVICES[id][0];
        $('a', el).addEventListener('click', () => window.__openService && window.__openService(id));
        list.append(el);
      });
      $('.btn', r).href = waUrl(msg);
      $('.linkbtn', r).addEventListener('click', () => { step = 0; answers = []; renderQ(); });
      stage.append(r);
    };

    back.addEventListener('click', () => {
      if (count.textContent === 'Resultado') { step = QUESTIONS.length - 1; renderQ(); return; }
      if (step > 0) { step--; renderQ(); }
    });
    renderQ();
  }

  /* ---------- formulário → WhatsApp ---------- */
  const form = $('#form');
  if (form) {
    const err = $('.form__err', form);
    form.addEventListener('submit', e => {
      e.preventDefault();
      const nome = form.nome.value.trim(), assunto = form.assunto.value, msg = form.mensagem.value.trim();
      form.nome.classList.toggle('bad', !nome); form.assunto.classList.toggle('bad', !assunto);
      err.hidden = !!(nome && assunto);
      if (!nome || !assunto) return;
      const text = `Olá, tudo bem? Meu nome é ${nome} e gostaria de falar com o contador Alex sobre: ${assunto}.` + (msg ? `\n\n${msg}` : '');
      track('generate_lead', { method: 'formulario_whatsapp', subject: assunto });
      window.open(waUrl(text), '_blank', 'noopener');
    });
    form.addEventListener('input', e => e.target.classList.remove('bad'));
  }
})();
