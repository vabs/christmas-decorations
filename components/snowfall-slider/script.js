/* Snowfall Slider — publishes the range's value as --xm-val (0–1) on the
   component root, which is all the CSS needs to decide how many flakes fall
   and how fast. Self-initialising, safe to include twice. */
(function () {
  document.querySelectorAll('.xm-snowfall').forEach(function (root) {
    if (root.dataset.xmSnowfallInit) return;
    root.dataset.xmSnowfallInit = '1';

    var input = root.querySelector('.xm-snowfall__input');
    if (!input) return;

    function publish() {
      var min = Number(input.min || 0);
      var max = Number(input.max || 100);
      var span = max - min || 1;
      root.style.setProperty('--xm-val', ((Number(input.value) - min) / span).toFixed(4));
    }

    input.addEventListener('input', publish);
    publish();
  });
})();
