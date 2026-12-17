/* Cookie Stepper — the two buttons, and the bites.
   stepUp/stepDown are the input's own methods, so min, max and step are
   respected without reimplementing them. The cookie loses a bite for each
   step down from max and gets it back on the way up. Self-initialising,
   safe to include twice. */
(function () {
  var BITES = 4;   // how many bites the stylesheet draws

  document.querySelectorAll('.xm-cookie-step').forEach(function (root) {
    if (root.dataset.xmCookieStepInit) return;
    root.dataset.xmCookieStepInit = '1';

    var input = root.querySelector('.xm-cookie-step__input');
    var cookie = root.querySelector('.xm-cookie-step__cookie');
    var status = root.querySelector('.xm-cookie-step__status');
    var buttons = root.querySelectorAll('[data-step]');
    if (!input) return;

    var timer;
    var last = Number(input.value);

    function bites() {
      var min = input.min === '' ? 0 : Number(input.min);
      var max = input.max === '' ? min + BITES : Number(input.max);
      var value = Number(input.value);
      if (!isFinite(value) || max <= min) return 0;
      var eaten = (max - Math.min(Math.max(value, min), max)) / (max - min);
      return Math.round(eaten * BITES);
    }

    function animate(kind) {
      delete root.dataset.chomp;
      delete root.dataset.restore;
      void root.offsetWidth;            // restart the animation
      root.dataset[kind] = '';
      clearTimeout(timer);
      timer = setTimeout(function () {
        delete root.dataset.chomp;
        delete root.dataset.restore;
      }, 600);
    }

    function sync() {
      var value = Number(input.value);
      if (cookie) cookie.dataset.bites = String(bites());
      if (isFinite(value) && input.value !== '' && value !== last) {
        animate(value < last ? 'chomp' : 'restore');
        last = value;
      }

      buttons.forEach(function (btn) {
        var dir = Number(btn.dataset.step);
        var limit = dir < 0 ? input.min : input.max;
        var atLimit = limit !== '' && (dir < 0 ? value <= Number(limit) : value >= Number(limit));
        // A disabled button drops focus to <body>; hand it to the field.
        if (atLimit && document.activeElement === btn) input.focus();
        btn.disabled = atLimit;
      });
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (Number(btn.dataset.step) < 0) input.stepDown();
        else input.stepUp();
        input.dispatchEvent(new Event('change', { bubbles: true }));
        sync();
        if (status) {
          var n = Number(input.value);
          status.textContent = n + (n === 1 ? ' cookie' : ' cookies');
        }
      });
    });

    input.addEventListener('input', sync);
    sync();
  });
})();
