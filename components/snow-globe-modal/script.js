/* Snow Globe Modal — opens the dialog, and reopens it when "Shake it again"
   closes it so the snow falls afresh. That is the whole script: closing is a
   <form method="dialog">, and Escape, focus trapping and the backdrop are the
   browser's own. Self-initialising, safe to include twice. */
(function () {
  document.querySelectorAll('.xm-snow-globe').forEach(function (root) {
    if (root.dataset.xmSnowGlobeInit) return;
    root.dataset.xmSnowGlobeInit = '1';

    var open = root.querySelector('.xm-snow-globe__open');
    var dialog = root.querySelector('.xm-snow-globe__dialog');
    if (!open || !dialog) return;

    function show() {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');   // very old browsers: inline, no backdrop
    }

    open.addEventListener('click', show);

    // Wait a frame after closing so the [open] animations restart.
    dialog.addEventListener('close', function () {
      if (dialog.returnValue !== 'again') return;
      dialog.returnValue = '';
      requestAnimationFrame(function () {
        requestAnimationFrame(show);
      });
    });
  });
})();
