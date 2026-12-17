/* Toy Sack Upload — mirrors the drag state onto the root, cinches the sack
   once files are in, and lists (and announces) what went in. The upload
   itself is the native input's job. Self-initialising, safe to include twice. */
(function () {
  document.querySelectorAll('.xm-sack-drop').forEach(function (root) {
    if (root.dataset.xmSackDropInit) return;
    root.dataset.xmSackDropInit = '1';

    var input = root.querySelector('.xm-sack-drop__input');
    var zone = root.querySelector('.xm-sack-drop__zone') || root;
    var list = root.querySelector('.xm-sack-drop__list');
    if (!input) return;

    var depth = 0;   // dragenter/dragleave fire per child; count them.

    zone.addEventListener('dragenter', function (e) {
      e.preventDefault();
      depth++;
      root.dataset.hovering = '';
    });

    zone.addEventListener('dragover', function (e) { e.preventDefault(); });

    zone.addEventListener('dragleave', function () {
      depth = Math.max(0, depth - 1);
      if (!depth) delete root.dataset.hovering;
    });

    zone.addEventListener('drop', function () {
      depth = 0;
      delete root.dataset.hovering;
    });

    function update() {
      var files = Array.prototype.slice.call(input.files || []);

      if (files.length) root.dataset.filled = '';
      else delete root.dataset.filled;

      if (!list) return;
      list.textContent = '';
      if (!files.length) return;

      // The summary is what a screen reader hears from the live region.
      var summary = document.createElement('span');
      summary.className = 'xm-sack-drop__summary';
      summary.textContent = files.length === 1
        ? '1 present in the sack:'
        : files.length + ' presents in the sack:';
      list.append(summary);

      files.slice(0, 5).forEach(function (file) {
        var tag = document.createElement('span');
        tag.className = 'xm-sack-drop__file';
        tag.textContent = file.name;
        list.append(tag, ' ');
      });

      if (files.length > 5) {
        var more = document.createElement('span');
        more.className = 'xm-sack-drop__file';
        more.textContent = '+' + (files.length - 5) + ' more';
        list.append(more);
      }
    }

    input.addEventListener('change', update);
    update();   // a restored form may already hold files
  });
})();
