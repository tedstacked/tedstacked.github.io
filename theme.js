// Light/dark switch. Uses the saved choice, or the device setting on a first visit.
// Runs in <head> so the right colours are set before the page is drawn.
(function () {
  var root = document.documentElement;
  root.classList.add('js');

  var saved = null;
  try { saved = localStorage.getItem('theme'); } catch (e) {}
  var dark = saved ? saved === 'dark'
                   : window.matchMedia('(prefers-color-scheme: dark)').matches;

  function apply() {
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
  }
  apply();

  document.addEventListener('DOMContentLoaded', function () {
    var button = document.getElementById('theme-switch');

    function paint() {
      apply();
      button.setAttribute('aria-checked', String(dark));
    }

    button.addEventListener('click', function () {
      dark = !dark;
      try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (e) {}
      // Cross-fade the whole page where the browser can; otherwise just switch.
      var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (document.startViewTransition && !calm) document.startViewTransition(paint).ready.catch(function () {});
      else paint();
    });

    paint();
  });
})();
