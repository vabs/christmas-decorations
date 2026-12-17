/* Frosted Window Textarea — counts the lines written so far and publishes
   how much frost has been cleared as --xm-clear (0–1) on the component root.
   Only a number is ever written: the text itself never leaves the field.
   Self-initialising, safe to include twice. */
(function () {
  var LINES_TO_CLEAR = 5;

  document.querySelectorAll('.xm-frost-window').forEach(function (root) {
    if (root.dataset.xmFrostWindowInit) return;
    root.dataset.xmFrostWindowInit = '1';

    var input = root.querySelector('.xm-frost-window__input');
    if (!input) return;

    function publish() {
      var lines = input.value.split('\n').filter(function (line) {
        return line.trim() !== '';
      }).length;
      var clear = Math.min(lines / LINES_TO_CLEAR, 1);
      root.style.setProperty('--xm-clear', clear.toFixed(3));
    }

    input.addEventListener('input', publish);
    publish();
  });
})();
