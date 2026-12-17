/* Gingerbread Password — reveal toggle and rejection message.
   Self-initialising, safe to include twice. Everything visual is CSS; this
   swaps the input type, keeps the button's state announced, links the hint
   with a generated id, and says why a value was rejected. */
(function () {
  var count = 0;

  document.querySelectorAll('.xm-gingerbread-pass').forEach(function (root) {
    if (root.dataset.xmGingerbreadPassInit) return;
    root.dataset.xmGingerbreadPassInit = '1';

    var input = root.querySelector('.xm-gingerbread-pass__input');
    var toggle = root.querySelector('.xm-gingerbread-pass__toggle');
    var hint = root.querySelector('.xm-gingerbread-pass__hint');
    var status = root.querySelector('.xm-gingerbread-pass__status');
    if (!input || !toggle) return;

    // Ids are minted here rather than shipped in the markup, so two copies
    // of the snippet never share one.
    if (hint) {
      count++;
      if (!hint.id) hint.id = 'xm-gingerbread-pass-hint-' + count + '-' + Math.random().toString(36).slice(2, 7);
      input.setAttribute('aria-describedby', hint.id);
    }

    toggle.addEventListener('click', function () {
      var revealed = input.type === 'text';
      input.type = revealed ? 'password' : 'text';
      toggle.setAttribute('aria-pressed', String(!revealed));
      toggle.setAttribute('aria-label', revealed ? 'Show password' : 'Hide password');
      input.focus({ preventScroll: true });
    });

    function message() {
      var v = input.validity;
      if (v.tooShort) {
        return 'Too short: ' + input.value.length + ' of ' + input.minLength + ' characters. He crumbled.';
      }
      if (v.valueMissing) return 'A password is needed.';
      return input.validationMessage || 'That password was rejected.';
    }

    // Judge on commit (blur/change), like :user-invalid, then clear as soon
    // as the value is fixed rather than waiting for the next blur.
    function judge() {
      if (!input.value && !input.required) { clear(); return; }
      if (input.checkValidity()) { clear(); return; }
      input.setAttribute('aria-invalid', 'true');
      if (status) status.textContent = message();
    }

    function clear() {
      input.removeAttribute('aria-invalid');
      if (status) status.textContent = '';
    }

    input.addEventListener('change', judge);
    input.addEventListener('input', function () {
      if (input.getAttribute('aria-invalid') === 'true' && input.checkValidity()) clear();
    });
    // Form submission fires 'invalid' before the browser's own bubble.
    input.addEventListener('invalid', function () {
      input.setAttribute('aria-invalid', 'true');
      if (status) status.textContent = message();
    });
  });
})();
