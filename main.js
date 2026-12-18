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

  // (The Tech stack grid rises as one piece: a cell on its own would leave a blank block.)
  var risers = '.about h2, .prose, .deck h3, .section > .wrap > h2, .kit, .lift > *';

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
  //    piled:   when the page loads, every card sits on a pile.
  //    dealing: once the grid has come into view, they are dealt into it.
  //    dealt:   they stay put until the page is loaded again.
  // ------------------------------------------------------------------

  var about = document.querySelector('.about');
  var deck = document.querySelector('.deck');
  var grid = document.querySelector('.deck__cards');
  var pile = document.querySelector('.deck__pile');
  var cards = Array.prototype.slice.call(document.querySelectorAll('.deck .card:not(.card--member)'));
  var lean = [-3, 2.5, -1.5, 3.5, -2.5, 1.5];   // degrees: how each card on the pile is turned
  var nudge = [-5, 6, -8, 4, -3, 7];            // pixels: how far it sits off-centre
  var spots = [];                               // for each card: where it sits on the pile
  var state = 'idle';
  var dealSoon = null;   // the short wait between the grid coming into view and the deal

  function startDeck() {
    if (!deck || !cards.length || calm.matches || !cards[0].animate) return;
    state = 'piled';
    deck.classList.add('is-piled');
    measureDeck();
  }

  // Work out, for each card, the move from its place in the grid to its place
  // on the pile, and put it there. offsetLeft/offsetTop ignore transforms, so
  // this is safe to run again when the window changes size.
  function measureDeck() {
    if (state !== 'piled') return;
    var n = cards.length;
    spots = cards.map(function (card, i) {
      var level = n - 1 - i;   // the first card in the grid is dealt first, so it lies on top
      var w = card.offsetWidth;
      var h = card.offsetHeight;
      var scale = Math.max(0.7, Math.min(1, pile.offsetWidth / w, 216 / w));   // on the pile, no card is wider than 216px
      var tall = Math.min(pile.offsetHeight, 240);                              // and the pile is at most 240px tall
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
    cards.forEach(function (card, i) {
      card.style.transform = pose(spots[i]);
      card.style.zIndex = spots[i].level + 1;
    });
  }

  function pose(spot) {
    return 'translate(' + spot.x.toFixed(1) + 'px,' + spot.y.toFixed(1) + 'px) rotate(' + spot.turn + 'deg) scale(' + spot.scale.toFixed(3) + ')';
  }

  // Deal once the grid is properly on screen and has stayed there for a moment.
  // (The wait means a jump past it from the rail does not set it off unseen.)
  function watchDeck(screen) {
    var box = grid.getBoundingClientRect();
    var inView = box.top < screen * 0.6 && box.bottom > screen * 0.25;
    if (inView && !dealSoon) dealSoon = setTimeout(deal, 300);
    if (!inView && dealSoon) {
      clearTimeout(dealSoon);
      dealSoon = null;
    }
  }

  // Deal: one row of the grid at a time, top row first. Every card of a row
  // leaves the pile at the same moment, so the number of batches follows the
  // number of columns the window has room for. About a second and a half.
  function deal() {
    if (state !== 'piled') return;
    state = 'dealing';
    deck.classList.remove('is-piled');
    var left = cards.length;

    // Cards in the same row have the same offsetTop: list the rows from the top down.
    var rows = [];
    cards.forEach(function (card) {
      if (rows.indexOf(card.offsetTop) === -1) rows.push(card.offsetTop);
    });
    rows.sort(function (a, b) { return a - b; });
    // The wait between two rows. With many rows (a narrow window) it gets shorter,
    // so the last row never starts more than a second after the first.
    var wait = Math.min(170, 1000 / Math.max(1, rows.length - 1));

    cards.forEach(function (card, i) {
      var spot = spots[i];
      var from = pose(spot);
      var half = 'translate(' + (spot.x * 0.42).toFixed(1) + 'px,' + (spot.y * 0.42 - 28).toFixed(1) + 'px) rotate(' + (spot.turn - 9) + 'deg) scale(' + ((spot.scale + 1) / 2).toFixed(3) + ')';

      var flight = card.animate(
        [{ transform: from }, { transform: half, offset: 0.55 }, { transform: 'none' }],
        { duration: 650, delay: rows.indexOf(card.offsetTop) * wait, easing: 'cubic-bezier(0.25, 0.8, 0.25, 1)', fill: 'both' }
      );
      flight.onfinish = function () {
        card.style.transform = card.style.zIndex = '';
        flight.cancel();
        left -= 1;
        if (left === 0) finishDeck();
      };
    });
  }

  function finishDeck() {
    state = 'dealt';
    deck.classList.add('is-dealt');   // style.css fans the group cards out once
  }

  // If someone turns on Reduce Motion before the deal, put the cards straight in the grid.
  function stopDeck() {
    if (state !== 'piled') return;
    clearTimeout(dealSoon);
    deck.classList.remove('is-piled');
    cards.forEach(function (card) {
      card.style.transform = card.style.zIndex = '';
    });
    finishDeck();
  }

  // ------------------------------------------------------------------
  // 4. Group cards (SSO, Data warehouses). Pressing one deals the member
  //    cards that follow it into the grid; pressing again takes them back.
  // ------------------------------------------------------------------

  var flightEase = 'cubic-bezier(0.25, 0.8, 0.25, 1)';

  function membersOf(group) {
    var list = [];
    var next = group.nextElementSibling;
    while (next && next.classList.contains('card--member')) {
      list.push(next);
      next = next.nextElementSibling;
    }
    return list;
  }

  function boxes(list) {
    return list.map(function (card) { return card.getBoundingClientRect(); });
  }

  // Cards that got pushed along slide from where they were to where they are now.
  function settle(list, before) {
    list.forEach(function (card, i) {
      var now = card.getBoundingClientRect();
      var dx = before[i].left - now.left;
      var dy = before[i].top - now.top;
      if (!dx && !dy) return;
      card.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 450, easing: flightEase });
    });
  }

  // How far a member card is from the middle of its group card.
  function gap(group, member) {
    var g = group.getBoundingClientRect();
    var m = member.getBoundingClientRect();
    return { x: g.left + g.width / 2 - m.left - m.width / 2, y: g.top + g.height / 2 - m.top - m.height / 2 };
  }

  function toggleGroup(group) {
    // Not while the cards are still on the pile or in the air.
    if (group.busy || state === 'piled' || state === 'dealing') return;

    var face = group.querySelector('.card__face');
    var members = membersOf(group);
    var others = Array.prototype.filter.call(deck.querySelectorAll('.card'), function (card) {
      return card.offsetParent && members.indexOf(card) === -1;
    });
    var before = boxes(others);
    var still = calm.matches || !group.animate;
    var left = members.length;

    if (!group.classList.contains('is-open')) {
      // Open: show the members, then fly each one out from the group card.
      group.classList.add('is-open');
      face.setAttribute('aria-expanded', 'true');
      members.forEach(function (member) { member.classList.add('is-out'); });
      if (still) return;

      group.busy = true;
      settle(others, before);
      members.forEach(function (member, i) {
        var d = gap(group, member);
        member.style.zIndex = 2;
        var flight = member.animate([
          { transform: 'translate(' + d.x + 'px,' + d.y + 'px) rotate(-6deg) scale(0.9)', opacity: 0 },
          { opacity: 1, offset: 0.2 },
          { transform: 'translate(' + d.x * 0.4 + 'px,' + (d.y * 0.4 - 24) + 'px) rotate(5deg) scale(0.96)', offset: 0.55 },
          { transform: 'none', opacity: 1 }
        ], { duration: 600, delay: i * 130, easing: flightEase, fill: 'backwards' });
        flight.onfinish = function () {
          member.style.zIndex = '';
          left -= 1;
          if (left === 0) group.busy = false;
        };
      });
      return;
    }

    // Close: fly the members back, then hide them and let the rest close the gap.
    group.classList.remove('is-open');
    face.setAttribute('aria-expanded', 'false');

    function tuckAway() {
      before = boxes(others);
      members.forEach(function (member) {
        member.classList.remove('is-out');
        member.getAnimations().forEach(function (flight) { flight.cancel(); });
      });
      if (!still) settle(others, before);
      group.busy = false;
    }
    if (still) { tuckAway(); return; }

    group.busy = true;
    members.forEach(function (member, i) {
      var d = gap(group, member);
      var flight = member.animate([
        { transform: 'none', opacity: 1 },
        { transform: 'translate(' + d.x + 'px,' + d.y + 'px) rotate(-6deg) scale(0.9)', opacity: 0 }
      ], { duration: 350, delay: (members.length - 1 - i) * 70, easing: 'cubic-bezier(0.5, 0, 0.75, 0.3)', fill: 'forwards' });
      flight.onfinish = function () {
        left -= 1;
        if (left === 0) tuckAway();
      };
    });
  }

  if (deck) {
    deck.addEventListener('click', function (event) {
      var face = event.target.closest ? event.target.closest('.card__face') : null;
      if (face) toggleGroup(face.parentNode);
    });
  }

  // ------------------------------------------------------------------
  // 5. On scroll: the current section, the cards, and the Experience line.
  // ------------------------------------------------------------------

  var line = document.querySelector('.timeline');

  function update() {
    var screen = window.innerHeight;
    findCurrent(screen);

    if (state === 'piled') watchDeck(screen);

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
