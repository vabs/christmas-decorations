/* Cocoa Mug Slider — publishes the range's value as --xm-val (0–1) and keeps
   the readout in step. Self-initialising, safe to include twice. */
(function () {
  document.querySelectorAll('.xm-cocoa').forEach(function (root) {
    if (root.dataset.xmCocoaInit) return;
    root.dataset.xmCocoaInit = '1';

    var input = root.querySelector('.xm-cocoa__input');
    var readout = root.querySelector('.xm-cocoa__readout');
    if (!input) return;

    function publish() {
      var min = Number(input.min || 0);
      var max = Number(input.max || 100);
      var span = max - min || 1;
      var ratio = (Number(input.value) - min) / span;
      root.style.setProperty('--xm-val', ratio.toFixed(4));
      if (readout) readout.textContent = Math.round(ratio * 100) + '% full';
    }

    input.addEventListener('input', publish);
    publish();
  });
})();
