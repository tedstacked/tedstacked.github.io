// Section behaviour: the stacking sheets, the bar's sliding pill, and the photo fallback.
// The page still reads top to bottom if this file does not load.
(function () {
  var root = document.documentElement;
  var sheets = Array.prototype.slice.call(document.querySelectorAll('.sheet'));
  var marks = sheets.map(function (sheet) { return sheet.previousElementSibling; });
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
  var scroller = document.querySelector('.nav__scroll');
  var thumb = document.querySelector('.nav__thumb');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var line = document.querySelector('.timeline');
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

  // 1. Stacking. A sheet taller than the screen has to scroll to its end before it
  //    pins, so each one gets its own "top": 0, or a negative number if it is tall.
  function setPins() {
    root.classList.toggle('stack', !calm.matches);
    sheets.forEach(function (sheet) {
      var pin = Math.min(0, window.innerHeight - sheet.offsetHeight);
      sheet.style.setProperty('--pin', pin + 'px');
    });
  }

  // 2. On scroll: work out which section we are in, and three numbers from 0 to 1:
  //    --cover  how far the next sheet has slid over this one
  //    --enter  how far this sheet has slid up into view
  //    --read   how far down the Experience timeline we are
  function update() {
    var screen = window.innerHeight;
    var tops = marks.map(function (mark) { return mark.getBoundingClientRect().top; });
    var stacking = root.classList.contains('stack');
    var active = 0;

    tops.forEach(function (top, i) {
      if (top <= screen * 0.5) active = i;
    });

    sheets.forEach(function (sheet, i) {
      var next = tops[i + 1];
      var cover = stacking && next !== undefined ? clamp(1 - next / screen) : 0;
      var enter = stacking && i > 0 ? clamp(1 - tops[i] / screen) : 1;
      put(sheet, '--cover', cover);
      put(sheet, '--enter', enter);
    });

    if (line) {
      var box = line.getBoundingClientRect();
      put(line, '--read', stacking ? clamp((screen * 0.9 - box.top) / box.height) : 1);
    }

    setCurrent(sheets[active].getAttribute('data-nav'));
  }

  // 3. The bar: mark the current link and slide the green pill under it.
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
    thumb.style.width = link.offsetWidth + 'px';
    thumb.style.transform = 'translateX(' + link.offsetLeft + 'px)';
    // On a phone the bar scrolls sideways: keep the current link in view.
    var left = link.offsetLeft - (scroller.clientWidth - link.offsetWidth) / 2;
    scroller.scrollTo({ left: left, behavior: calm.matches ? 'auto' : 'smooth' });
  }

  // When the window or a sheet changes size, measure everything again.
  function refresh() {
    setPins();
    var link = document.querySelector('.nav a[aria-current]');
    if (link) moveThumb(link);
    update();
  }

  // The browser sends "scroll" at most once per frame, so update() can run directly.
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', refresh);
  calm.addEventListener('change', refresh);
  if (window.ResizeObserver) {
    var watcher = new ResizeObserver(refresh);
    sheets.forEach(function (sheet) { watcher.observe(sheet); });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);

  // 4. Keyboard: if Tab lands on something hidden under the next sheet or under
  //    the bar, scroll so it can be seen.
  document.addEventListener('focusin', function (event) {
    var target = event.target;
    var sheet = target.closest ? target.closest('.sheet') : null;
    if (!sheet) return;

    var i = sheets.indexOf(sheet);
    var box = target.getBoundingClientRect();
    var screen = window.innerHeight;
    var nextTop = marks[i + 1] ? marks[i + 1].getBoundingClientRect().top : Infinity;
    var underNext = root.classList.contains('stack') && box.bottom > nextTop;
    var underBar = box.top < 80;
    if (!underNext && !underBar) return;

    var start = marks[i].getBoundingClientRect().top + window.scrollY;
    var end = start + sheet.offsetHeight;
    var y = start + (box.top - sheet.getBoundingClientRect().top);
    var to = Math.min(y - screen * 0.4, end - screen);
    window.scrollTo(0, Math.max(start, to));
  });

  // 5. Profile photo: if assets/profile.jpg is missing, show the initials instead.
  var photo = document.querySelector('.portrait img');
  function noPhoto() { photo.remove(); }
  if (photo) {
    if (photo.complete && !photo.naturalWidth) noPhoto();
    else photo.addEventListener('error', noPhoto);
  }

  setPins();
  update();
})();
