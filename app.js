/* المترافع — تفاعلات خفيفة لمعاينة التصميم */
(function () {
  'use strict';

  /* عدّادات تصعد عند ظهورها */
  var counters = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window && counters.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var el = e.target;
        var target = parseFloat(el.getAttribute('data-count'));
        var suffix = el.getAttribute('data-suffix') || '';
        var t0 = null, dur = 900;
        function step(ts) {
          if (!t0) t0 = ts;
          var p = Math.min((ts - t0) / dur, 1);
          var v = Math.round(target * (1 - Math.pow(1 - p, 3)));
          el.textContent = v.toLocaleString('en-US') + suffix;
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.4 });
    counters.forEach(function (c) { io.observe(c); });
  }

  /* سجل الموكلين: بحث فوري + تصفية بالنوع */
  var searchInput = document.getElementById('client-search');
  var table = document.getElementById('clients-table');
  if (searchInput && table) {
    var rows = Array.prototype.slice.call(table.querySelectorAll('tbody tr[data-type]'));
    var countEl = document.getElementById('visible-count');
    var emptyEl = document.getElementById('no-results');
    var activeType = 'all';

    function apply() {
      var q = searchInput.value.trim();
      var shown = 0;
      rows.forEach(function (r) {
        var okType = activeType === 'all' || r.getAttribute('data-type') === activeType;
        var okText = !q || r.textContent.indexOf(q) !== -1;
        var show = okType && okText;
        r.style.display = show ? '' : 'none';
        if (show) shown++;
      });
      if (countEl) countEl.textContent = shown;
      if (emptyEl) emptyEl.style.display = shown ? 'none' : '';
    }
    searchInput.addEventListener('input', apply);
    document.querySelectorAll('.chip[data-filter]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        document.querySelectorAll('.chip[data-filter]').forEach(function (c) { c.classList.remove('on'); });
        chip.classList.add('on');
        activeType = chip.getAttribute('data-filter');
        apply();
      });
    });
    apply();
  }

  /* ملف القضية: تبويبات السجل / المستندات / الحساب */
  var tabBtns = document.querySelectorAll('.file-tabs button[data-tab]');
  if (tabBtns.length) {
    tabBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        tabBtns.forEach(function (b) { b.classList.remove('on'); });
        btn.classList.add('on');
        document.querySelectorAll('.tab-pane').forEach(function (p) { p.classList.remove('on'); });
        var pane = document.getElementById('pane-' + btn.getAttribute('data-tab'));
        if (pane) pane.classList.add('on');
      });
    });
  }
})();
