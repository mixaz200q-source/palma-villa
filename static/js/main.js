/* PAL'MA — публичный сайт.
   Всё поведение страницы одним файлом: прелоадер, навигация, появление
   при скролле, parallax, галерея с лайтбоксом, планы с зумом, форма, аналитика.
   Анимации медленные (п.24), при prefers-reduced-motion отключаются. */

(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isMobile = window.matchMedia('(max-width: 860px)').matches;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* ─────────── 1. Прелоадер и запуск hero ─────────── */

  function startHero() {
    var hero = $('#hero');
    if (hero) hero.classList.add('is-ready');
  }

  (function preloader() {
    var el = $('#preloader');
    if (!el) { startHero(); return; }

    var done = false;
    function finish() {
      if (done) return;
      done = true;
      el.classList.add('is-done');
      startHero();
      setTimeout(function () { el.remove(); }, 1300);
    }

    // Ждём hero-картинку, но не дольше 2.5с — иначе экран висит чёрным.
    var heroImg = $('#hero img');
    var minDelay = reduceMotion ? 0 : 900;

    if (heroImg && !heroImg.complete) {
      heroImg.addEventListener('load', function () { setTimeout(finish, minDelay); });
      heroImg.addEventListener('error', finish);
    } else {
      setTimeout(finish, minDelay);
    }
    setTimeout(finish, 2500);
  }());

  /* ─────────── 2. Навигация ─────────── */

  (function nav() {
    var nav = $('#nav');
    var burger = $('#burger');
    var links = $('#navLinks');
    if (!nav) return;

    var lastY = window.pageYOffset;

    function onScroll() {
      var y = window.pageYOffset;
      nav.classList.toggle('is-solid', y > 80);
      // Прячем шапку при движении вниз, возвращаем при движении вверх.
      var menuOpen = links && links.classList.contains('is-open');
      nav.classList.toggle('is-hidden', y > 400 && y > lastY && !menuOpen);
      lastY = y;
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (burger && links) {
      burger.addEventListener('click', function () {
        var open = links.classList.toggle('is-open');
        burger.classList.toggle('is-open', open);
        burger.setAttribute('aria-expanded', String(open));
        document.body.classList.toggle('is-locked', open);
      });

      $$('.nav__link', links).forEach(function (a) {
        a.addEventListener('click', function () {
          links.classList.remove('is-open');
          burger.classList.remove('is-open');
          burger.setAttribute('aria-expanded', 'false');
          document.body.classList.remove('is-locked');
        });
      });
    }

    // Плавный переход по якорям с учётом высоты шапки.
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href');
        if (id === '#' || id.length < 2) return;
        var target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        var top = target.getBoundingClientRect().top + window.pageYOffset - 10;
        window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
      });
    });
  }());

  /* ─────────── 3. Появление при скролле ─────────── */

  (function reveal() {
    var items = $$('[data-reveal]');
    if (!items.length) return;

    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);   // показываем один раз
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });

    items.forEach(function (el) { io.observe(el); });
  }());

  /* ─────────── 4. Счётчики характеристик ─────────── */

  (function counters() {
    var items = $$('[data-count]');
    if (!items.length) return;

    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.textContent = el.dataset.count; });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        io.unobserve(el);

        var raw = String(el.dataset.count).replace(',', '.');
        var target = parseFloat(raw);
        if (isNaN(target)) { el.textContent = el.dataset.count; return; }

        var decimals = (raw.split('.')[1] || '').length;
        var start = performance.now();
        var dur = 1600;

        function tick(now) {
          var p = Math.min(1, (now - start) / dur);
          var eased = 1 - Math.pow(1 - p, 3);
          var value = (target * eased).toFixed(decimals);
          el.textContent = decimals ? value.replace('.', ',') : String(Math.round(target * eased));
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.4 });

    items.forEach(function (el) { io.observe(el); });
  }());

  /* ─────────── 5. Parallax ─────────── */

  (function parallax() {
    var blocks = $$('[data-parallax-bg], [data-parallax]');
    if (!blocks.length || reduceMotion) return;

    var ticking = false;

    function update() {
      ticking = false;
      var vh = window.innerHeight;
      blocks.forEach(function (block) {
        var rect = block.getBoundingClientRect();
        if (rect.bottom < -200 || rect.top > vh + 200) return;
        // -1..1 относительно центра экрана
        var progress = (rect.top + rect.height / 2 - vh / 2) / vh;
        var shift = progress * (block.hasAttribute('data-parallax-bg') ? -60 : -34);
        var img = block.querySelector('img');
        if (img) img.style.transform = 'translate3d(0,' + shift.toFixed(1) + 'px,0)';
      });
    }

    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }, { passive: true });

    window.addEventListener('resize', update);
    update();
  }());

  /* ─────────── 6. Lifestyle: смена кадра и строки ─────────── */

  (function lifestyle() {
    var section = $('[data-lifestyle]');
    if (!section) return;

    var imgs = $$('[data-life-img]', section);
    var lines = $$('[data-life-line]', section);
    if (imgs.length < 2 && lines.length < 2) return;

    var index = 0;
    var timer = null;

    function step() {
      index = (index + 1) % Math.max(imgs.length, lines.length);
      imgs.forEach(function (im, i) { im.classList.toggle('is-active', i === index % imgs.length); });
      lines.forEach(function (ln, i) { ln.classList.toggle('is-active', i === index % lines.length); });
    }

    // Крутим только пока блок на экране — иначе зря жжём кадры.
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && !timer && !reduceMotion) {
          timer = setInterval(step, 3600);
        } else if (!entry.isIntersecting && timer) {
          clearInterval(timer);
          timer = null;
        }
      });
    }, { threshold: 0.35 });

    io.observe(section);
  }());

  /* ─────────── 7. Лайтбокс ─────────── */

  var lightbox = (function () {
    var box = $('#lightbox');
    if (!box) return { open: function () {} };

    var img = $('#lbImg');
    var caption = $('#lbCaption');
    var counter = $('#lbCounter');
    var items = [];
    var index = 0;
    var lastFocus = null;

    function show(i) {
      index = (i + items.length) % items.length;
      var item = items[index];
      img.classList.remove('is-shown');
      var next = new Image();
      next.onload = function () {
        img.src = next.src;
        img.alt = item.caption || '';
        img.classList.add('is-shown');
      };
      next.src = item.src;
      caption.textContent = item.caption || '';
      counter.textContent = String(index + 1).padStart(2, '0') + ' / ' +
                            String(items.length).padStart(2, '0');
    }

    function open(list, start, trigger) {
      items = list;
      lastFocus = trigger || document.activeElement;
      box.classList.add('is-open');
      document.body.classList.add('is-locked');
      requestAnimationFrame(function () { box.classList.add('is-shown'); });
      show(start);
      $('#lbClose').focus();
    }

    function close() {
      box.classList.remove('is-shown');
      document.body.classList.remove('is-locked');
      setTimeout(function () {
        box.classList.remove('is-open');
        img.src = '';
      }, 400);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    $('#lbClose').addEventListener('click', close);
    $('#lbPrev').addEventListener('click', function () { show(index - 1); });
    $('#lbNext').addEventListener('click', function () { show(index + 1); });

    box.addEventListener('click', function (e) {
      if (e.target === box || e.target.classList.contains('lightbox__stage')) close();
    });

    document.addEventListener('keydown', function (e) {
      if (!box.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(index - 1);
      else if (e.key === 'ArrowRight') show(index + 1);
      else if (e.key === 'Tab') {
        // Запираем фокус внутри диалога.
        var focusable = $$('button', box);
        var first = focusable[0];
        var last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    // Свайп на мобильном.
    var startX = null;
    box.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 55) show(index + (dx < 0 ? 1 : -1));
      startX = null;
    }, { passive: true });

    return { open: open };
  }());

  /* ─────────── 8. Галереи ─────────── */

  (function galleries() {
    $$('[data-gallery]').forEach(function (grid) {
      function collect() {
        return $$('[data-full]', grid)
          .filter(function (f) { return !f.hidden; })
          .map(function (f) {
            return { src: f.dataset.full, caption: f.dataset.caption || '', node: f };
          });
      }

      grid.addEventListener('click', function (e) {
        var fig = e.target.closest('[data-full]');
        if (!fig) return;
        var list = collect();
        var start = list.findIndex(function (it) { return it.node === fig; });
        lightbox.open(list, Math.max(0, start), fig);
      });

      grid.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        var fig = e.target.closest('[data-full]');
        if (!fig) return;
        e.preventDefault();
        var list = collect();
        var start = list.findIndex(function (it) { return it.node === fig; });
        lightbox.open(list, Math.max(0, start), fig);
      });
    });
  }());

  /* ─────────── 9. Визуализации: помещения и «показать все» ─────────── */

  (function renders() {
    var tabs = $$('.renders__tab');
    if (!tabs.length) return;

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var key = tab.dataset.room;
        tabs.forEach(function (t) { t.classList.toggle('is-active', t === tab); });
        $$('[data-room-panel]').forEach(function (panel) {
          panel.hidden = panel.dataset.roomPanel !== key;
        });
      });
    });

    $$('[data-show-more]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var panel = btn.closest('[data-room-panel]');
        $$('.render.is-extra', panel).forEach(function (fig) { fig.hidden = false; });
        btn.parentNode.remove();
      });
    });
  }());

  /* ─────────── 10. Планы этажей: переключение и зум ─────────── */

  (function plans() {
    var stage = $('.plans__stage');
    var view = $('#planview');
    if (!stage || !view) return;

    $$('.plans__tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        var id = tab.dataset.plan;
        $$('.plans__tab').forEach(function (t) { t.classList.toggle('is-active', t === tab); });
        $$('[data-plan-img]', stage).forEach(function (im) {
          im.hidden = im.dataset.planImg !== id;
        });
      });
    });

    var pvImg = $('#pvImg');
    var scale = 1, tx = 0, ty = 0;

    function apply() {
      pvImg.style.transform =
        'translate(-50%, -50%) translate(' + tx + 'px,' + ty + 'px) scale(' + scale + ')';
    }

    function open(src) {
      pvImg.src = src;
      scale = 1; tx = 0; ty = 0;
      apply();
      view.classList.add('is-open');
      document.body.classList.add('is-locked');
      track('floorplan_open');
    }

    function close() {
      view.classList.remove('is-open');
      document.body.classList.remove('is-locked');
    }

    stage.addEventListener('click', function () {
      var visible = $$('[data-plan-img]', stage).filter(function (im) { return !im.hidden; })[0];
      if (visible) open(visible.src);
    });

    $('#pvClose').addEventListener('click', close);
    $('#pvIn').addEventListener('click', function () { scale = Math.min(6, scale * 1.4); apply(); });
    $('#pvOut').addEventListener('click', function () { scale = Math.max(1, scale / 1.4); apply(); });
    $('#pvReset').addEventListener('click', function () { scale = 1; tx = 0; ty = 0; apply(); });

    document.addEventListener('keydown', function (e) {
      if (view.classList.contains('is-open') && e.key === 'Escape') close();
    });

    // Перетаскивание мышью.
    var dragging = false, lastX = 0, lastY = 0;
    pvImg.addEventListener('pointerdown', function (e) {
      dragging = true; lastX = e.clientX; lastY = e.clientY;
      pvImg.setPointerCapture(e.pointerId);
    });
    pvImg.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      tx += e.clientX - lastX; ty += e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      apply();
    });
    pvImg.addEventListener('pointerup', function () { dragging = false; });
    pvImg.addEventListener('pointercancel', function () { dragging = false; });

    // Колесо — зум к курсору по вертикали.
    view.addEventListener('wheel', function (e) {
      if (!view.classList.contains('is-open')) return;
      e.preventDefault();
      scale = Math.min(6, Math.max(1, scale * (e.deltaY < 0 ? 1.12 : 0.89)));
      apply();
    }, { passive: false });

    // Щипок двумя пальцами.
    var pinchStart = null;
    view.addEventListener('touchstart', function (e) {
      if (e.touches.length === 2) {
        pinchStart = { dist: touchDist(e.touches), scale: scale };
      }
    }, { passive: true });

    view.addEventListener('touchmove', function (e) {
      if (e.touches.length === 2 && pinchStart) {
        e.preventDefault();
        var ratio = touchDist(e.touches) / pinchStart.dist;
        scale = Math.min(6, Math.max(1, pinchStart.scale * ratio));
        apply();
      }
    }, { passive: false });

    view.addEventListener('touchend', function (e) {
      if (e.touches.length < 2) pinchStart = null;
    }, { passive: true });

    function touchDist(touches) {
      var dx = touches[0].clientX - touches[1].clientX;
      var dy = touches[0].clientY - touches[1].clientY;
      return Math.hypot(dx, dy);
    }
  }());

  /* ─────────── 11. Видео ─────────── */

  (function video() {
    var frame = $('[data-video]');
    if (!frame) return;

    var play = $('.video__play', frame);
    if (!play) return;

    play.addEventListener('click', function () {
      var src = (isMobile && frame.dataset.srcMobile) ? frame.dataset.srcMobile : frame.dataset.src;
      if (!src) return;

      var node;
      if (/youtube|youtu\.be|vimeo/.test(src)) {
        node = document.createElement('iframe');
        node.src = src + (src.indexOf('?') > -1 ? '&' : '?') + 'autoplay=1';
        node.allow = 'autoplay; fullscreen; picture-in-picture';
        node.setAttribute('allowfullscreen', '');
      } else {
        node = document.createElement('video');
        node.src = src;
        node.controls = true;
        node.autoplay = true;
        node.muted = true;          // без звука, иначе браузер заблокирует автозапуск
        node.playsInline = true;
      }
      frame.innerHTML = '';
      frame.appendChild(node);
      track('video_play');
    });
  }());

  /* ─────────── 12. Форма заявки ─────────── */

  (function leadForm() {
    var form = $('#leadForm');
    if (!form) return;

    var submit = $('#leadSubmit');
    var label = $('[data-submit-label]', submit);
    var status = $('#leadStatus');
    var nameInput = $('#leadName');
    var contactInput = $('#leadContact');
    var contactType = 'phone';
    var busy = false;

    $$('.form__type').forEach(function (btn) {
      btn.addEventListener('click', function () {
        contactType = btn.dataset.type;
        $$('.form__type').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        contactInput.placeholder = contactType === 'phone'
          ? '+7 (___) ___-__-__'
          : '@username или телефон';
      });
    });

    // Маска телефона — только пока выбран способ «телефон».
    contactInput.addEventListener('input', function () {
      if (contactType !== 'phone') return;
      var digits = contactInput.value.replace(/\D/g, '').slice(0, 11);
      if (!digits) { contactInput.value = ''; return; }
      if (digits[0] === '8') digits = '7' + digits.slice(1);
      if (digits[0] !== '7') digits = '7' + digits;
      var out = '+7';
      if (digits.length > 1) out += ' (' + digits.slice(1, 4);
      if (digits.length >= 5) out += ') ' + digits.slice(4, 7);
      if (digits.length >= 8) out += '-' + digits.slice(7, 9);
      if (digits.length >= 10) out += '-' + digits.slice(9, 11);
      contactInput.value = out;
    });

    function setStatus(text, kind) {
      status.textContent = text;
      status.className = 'form__status' + (kind ? ' form__status--' + kind : '');
    }

    function setBusy(on) {
      busy = on;
      submit.disabled = on;
      label.innerHTML = on ? '<span class="spinner"></span>' : 'Записаться на показ';
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;

      var name = nameInput.value.trim();
      var contact = contactInput.value.trim();

      if (!name) { setStatus('Укажите, как к вам обращаться', 'err'); nameInput.focus(); return; }
      if (!contact) { setStatus('Укажите телефон или мессенджер', 'err'); contactInput.focus(); return; }

      setBusy(true);
      setStatus('');

      fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name, contact: contact, contact_type: contactType })
      })
        .then(function (res) {
          return res.json().catch(function () { return { ok: false }; })
            .then(function (data) { return { status: res.status, data: data }; });
        })
        .then(function (result) {
          if (result.status >= 200 && result.status < 300 && result.data && result.data.ok === true) {
            form.reset();
            setStatus('Спасибо. Мы свяжемся с вами для согласования индивидуального показа.', 'ok');
            track('presentation_request');   // только по факту успеха
          } else {
            setStatus((result.data && result.data.error) || 'Не удалось отправить заявку', 'err');
          }
        })
        .catch(function () {
          setStatus('Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.', 'err');
        })
        .then(function () { setBusy(false); });
    });
  }());

  /* ─────────── 13. Аналитика ─────────── */

  function track(event, params) {
    var id = window.METRIKA_ID;
    if (id && typeof window.ym === 'function') {
      window.ym(id, 'reachGoal', event, params || {});
    }
    if (typeof window.gtag === 'function') {
      window.gtag('event', event, params || {});
    }
  }

  (function analytics() {
    var id = window.METRIKA_ID;
    if (id) {
      // Инициализация счётчика — тег подключён в разметке асинхронно.
      window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
      window.ym.l = Number(new Date());
      window.ym(id, 'init', {
        clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: false
      });
    }

    document.addEventListener('click', function (e) {
      var el = e.target.closest('[data-analytics]');
      if (el) track(el.dataset.analytics);
    });

    // Глубина просмотра — по достигнутым рубежам, каждый шлём один раз.
    var marks = [25, 50, 75, 100];
    var sent = {};
    window.addEventListener('scroll', function () {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      if (max <= 0) return;
      var pct = Math.round((window.pageYOffset / max) * 100);
      marks.forEach(function (m) {
        if (pct >= m && !sent[m]) { sent[m] = true; track('scroll_depth_' + m); }
      });
    }, { passive: true });
  }());

  /* ─────────── 14. Тёмная карта ─────────── */

  (function map() {
    var box = $('[data-map]');
    if (!box) return;

    var lat = box.dataset.lat;
    var lng = box.dataset.lng;
    if (!lat || !lng) return;

    // Грузим карту лениво — она тяжёлая и лежит ниже первого экрана.
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.disconnect();
        var frame = document.createElement('iframe');
        frame.loading = 'lazy';
        frame.title = 'Расположение виллы';
        frame.src = 'https://yandex.ru/map-widget/v1/?ll=' + lng + '%2C' + lat +
                    '&z=15&pt=' + lng + ',' + lat + ',pm2grm';
        box.appendChild(frame);
      });
    }, { rootMargin: '200px' });

    io.observe(box);
  }());
}());
