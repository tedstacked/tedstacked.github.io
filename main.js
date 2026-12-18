// Page behaviour: the rail's sliding pill, things rising in as you scroll,
// the card animation in About, and the Experience line. If this file does
// not load, the page still reads top to bottom with everything in place.
(function () {
  var root = document.documentElement;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var sections = Array.prototype.slice.call(document.querySelectorAll('.section'));
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
  var nav = document.querySelector('.nav');
  var thumb = document.querySelector('.nav__thumb');
  var current = null;   // name of the section we are in

  function clamp(n) { return Math.min(1, Math.max(0, n)); }

  // Write a CSS variable on an element, but only when the value has changed.
  function put(el, name, value) {
    value = value.toFixed(3);
    el.vars = el.vars || {};
    if (el.vars[name] === value) return;
    el.vars[name] = value;
    el.style.setProperty(name, value);
  }

  // ------------------------------------------------------------------
  // 1. The rail: work out which section is on screen, mark its link and
  //    slide the pill to it. Clicking a link is a plain jump to "#name";
  //    the browser does the scrolling.
  // ------------------------------------------------------------------

  function findCurrent(screen) {
    var here = sections[0];
    sections.forEach(function (section) {
      if (section.getBoundingClientRect().top <= screen * 0.4) here = section;
    });
    // At the very bottom, the last section wins even if it is short.
    if (window.scrollY + screen >= root.scrollHeight - 2) here = sections[sections.length - 1];
    setCurrent(here.id);
  }

  function setCurrent(name) {
    if (name === current) return;
    current = name;
    links.forEach(function (link) {
      if (link.getAttribute('data-nav') === name) {
        link.setAttribute('aria-current', 'true');
        moveThumb(link);
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function moveThumb(link) {
    thumb.style.height = link.offsetHeight + 'px';
    thumb.style.transform = 'translateY(' + link.offsetTop + 'px)';
  }

  // ------------------------------------------------------------------
  // 2. Rising in. Headings and items that start below the screen wait
  //    there (class "wait") and rise in when they scroll into view.
  //    Things already on screen when the page loads are left alone.
  // ------------------------------------------------------------------

  var risers = '.about h2, .prose, .deck h3, .section > .wrap > h2, .section > .wrap > h3, .section > .wrap > .chips, .lift > *';

  function startRising() {
    if (calm.matches || !window.IntersectionObserver) return;

    var watcher = new IntersectionObserver(function (entries) {
      var nth = 0;   // items that arrive together rise one after another
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        watcher.unobserve(el);
        el.style.transitionDelay = Math.min(nth, 6) * 70 + 'ms';
        el.classList.remove('wait');
        nth += 1;
        setTimeout(function () { el.style.transitionDelay = ''; }, 1500);
      });
    }, { rootMargin: '0px 0px -10% 0px' });

    Array.prototype.forEach.call(document.querySelectorAll(risers), function (el) {
      el.classList.add('reveal');
      if (el.getBoundingClientRect().top > window.innerHeight) {
        el.classList.add('wait');
        watcher.observe(el);
      }
    });
  }

  // ------------------------------------------------------------------
  // 3. The cards under "Current tech stack at Fivetran".
  //    stacking: as you scroll, the cards land one by one on a pile.
  //    dealing:  when the grid is in view, they are dealt into it.
  //    dealt:    they stay put until the page is loaded again.
  // ------------------------------------------------------------------

  var about = document.querySelector('.about');
  var deck = document.querySelector('.deck');
  var grid = document.querySelector('.deck__cards');
  var pile = document.querySelector('.deck__pile');
  var cards = Array.prototype.slice.call(document.querySelectorAll('.deck .card'));
  var lean = [-3, 2.5, -1.5, 3.5, -2.5, 1.5];   // degrees: how each card on the pile is turned
  var nudge = [-5, 6, -8, 4, -3, 7];            // pixels: how far it sits off-centre
  var spots = [];                               // for each card: where it sits on the pile
  var state = 'idle';

  function startDeck() {
    if (!deck || !cards.length || calm.matches || !cards[0].animate) return;
    state = 'stacking';
    deck.classList.add('is-stacking');
    measureDeck();
  }

  // Work out, for each card, the move from its place in the grid to its place on the pile.
  // offsetLeft/offsetTop ignore transforms, so this is safe to run while cards are moved.
  function measureDeck() {
    if (state !== 'stacking') return;
    var n = cards.length;
    spots = cards.map(function (card, i) {
      var level = n - 1 - i;   // the first card in the grid is dealt first, so it lies on top
      var w = card.offsetWidth;
      var h = card.offsetHeight;
      var scale = Math.max(0.7, Math.min(1, pile.offsetWidth / w, 216 / w));   // on the pile, no card is wider than 216px
      // The pile is at most 240px tall, so its top is still on screen when the last card lands.
      var tall = Math.min(pile.offsetHeight, 240);
      var step = Math.max(3, Math.min((tall - h * scale) / (n - 1), h * scale * 0.86));
      var x = pile.offsetLeft + pile.offsetWidth / 2 + nudge[level % nudge.length];
      var y = pile.offsetTop + pile.offsetHeight - (h * scale) / 2 - level * step;
      return {
        level: level,
        x: x - (card.offsetLeft + w / 2),
        y: y - (card.offsetTop + h / 2),
        turn: lean[level % lean.length],
        scale: scale
      };
    });
  }

  function pose(spot, drop, turn) {
    return 'translate(' + spot.x.toFixed(1) + 'px,' + (spot.y + drop).toFixed(1) + 'px) rotate(' + turn.toFixed(2) + 'deg) scale(' + spot.scale.toFixed(3) + ')';
  }

  // How far along the stacking is, from 0 (nothing yet) to 1 (pile complete).
  // It starts when the foot of the pile comes on screen and ends when the grid
  // is comfortably in view, or the page cannot scroll any further.
  function deckProgress(screen) {
    var foot = pile.getBoundingClientRect().bottom;
    var since = screen * 0.94 - foot;
    if (since <= 0) return 0;
    var box = grid.getBoundingClientRect();
    var left = box.top + box.height / 2 - screen * 0.62;
    var room = root.scrollHeight - screen - window.scrollY;
    left = Math.min(left, room);
    if (left <= 1) return 1;
    return clamp(since / (since + left));
  }

  // Put every card where it belongs for this much progress.
  function stackTo(progress) {
    var n = cards.length;
    cards.forEach(function (card, i) {
      var spot = spots[i];
      var t = clamp(progress * n - spot.level);   // 0 = not dropped yet, 1 = landed
      var eased = 1 - Math.pow(1 - t, 3);
      var side = spot.level % 2 ? 14 : -14;
      card.style.transform = pose(spot, (1 - eased) * -90, spot.turn + (1 - eased) * side);
      card.style.opacity = clamp(t * 2.5);
      card.style.zIndex = spot.level + 1;
    });
  }

  // Deal: top card first, each one a moment after the last. About a second in all.
  function deal() {
    state = 'dealing';
    deck.classList.remove('is-stacking');
    var left = cards.length;

    cards.forEach(function (card, i) {
      var spot = spots[i];
      var from = pose(spot, 0, spot.turn);
      var half = 'translate(' + (spot.x * 0.42).toFixed(1) + 'px,' + (spot.y * 0.42 - 28).toFixed(1) + 'px) rotate(' + (spot.turn - 9) + 'deg) scale(' + ((spot.scale + 1) / 2).toFixed(3) + ')';
      card.style.transform = from;
      card.style.opacity = 1;

      var flight = card.animate(
        [{ transform: from }, { transform: half, offset: 0.55 }, { transform: 'none' }],
        { duration: 400, delay: i * 40, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)', fill: 'both' }
      );
      flight.onfinish = function () {
        card.style.transform = card.style.opacity = card.style.zIndex = '';
        flight.cancel();
        left -= 1;
        if (left === 0) state = 'dealt';
      };
    });
  }

  // If someone turns on Reduce Motion part-way, put the cards straight in the grid.
  function stopDeck() {
    if (state !== 'stacking') return;
    state = 'dealt';
    deck.classList.remove('is-stacking');
    cards.forEach(function (card) {
      card.style.transform = card.style.opacity = card.style.zIndex = '';
    });
  }

  // ------------------------------------------------------------------
  // 4. On scroll: the current section, the cards, and the Experience line.
  // ------------------------------------------------------------------

  var line = document.querySelector('.timeline');

  function update() {
    var screen = window.innerHeight;
    findCurrent(screen);

    if (state === 'stacking') {
      var progress = deckProgress(screen);
      if (progress >= 1) deal();
      else stackTo(progress);
    }

    if (line) {
      // --read: how far down the timeline you have scrolled (0 to 1).
      var box = line.getBoundingClientRect();
      put(line, '--read', calm.matches ? 1 : clamp((screen * 0.8 - box.top) / box.height));
    }
  }

  // When the window, the fonts or the layout change, measure again.
  function refresh() {
    var link = document.querySelector('.nav a[aria-current]');
    if (link) moveThumb(link);
    measureDeck();
    update();
  }

  // The browser sends "scroll" at most once per frame, so update() can run directly.
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', refresh);
  calm.addEventListener('change', function () {
    if (calm.matches) stopDeck();
    refresh();
  });
  if (window.ResizeObserver && about) new ResizeObserver(refresh).observe(about);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);

  startRising();
  startDeck();
  update();
  // Let the pill appear in place first; only later moves are animated.
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { nav.classList.add('is-ready'); });
  });
})();
