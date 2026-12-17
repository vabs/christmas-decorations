/* Ornament Tabs — assign each component instance its own native radio group.
   Self-initialising, safe to include twice, and safe inside a host form. */
(function () {
  document.querySelectorAll('.xm-ornament-tabs').forEach(function (root, index) {
    if (root.dataset.xmOrnamentTabsInit) return;
    root.dataset.xmOrnamentTabsInit = '1';

    var groupName = 'xm-ornament-tabs-' + (index + 1);
    root.querySelectorAll('.xm-ornament-tabs__input[type="radio"]').forEach(function (input) {
      input.name = groupName;
    });
  });
})();
