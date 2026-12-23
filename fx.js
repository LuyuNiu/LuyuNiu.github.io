// Visual effects: 3D point cloud hero, tilt cards, scroll reveal
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- scroll reveal ----------
  var els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    els.forEach(function (el, i) { el.style.transitionDelay = (el.dataset.d || 0) + 'ms'; io.observe(el); });
  } else els.forEach(function (el) { el.classList.add('in'); });

  // ---------- 3D tilt + glare ----------
  if (!reduce && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.tilt').forEach(function (c) {
      c.addEventListener('mousemove', function (e) {
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.transform = 'perspective(1000px) rotateX(' + ((0.5 - y) * 8) + 'deg) rotateY(' + ((x - 0.5) * 10) + 'deg) translateY(-6px)';
        c.style.setProperty('--gx', x * 100 + '%'); c.style.setProperty('--gy', y * 100 + '%');
      });
      c.addEventListener('mouseleave', function () { c.style.transform = ''; });
    });
  }

  // ---------- count-up numbers ----------
  document.querySelectorAll('.stats b').forEach(function (b) {
    var m = b.textContent.match(/^([^\d]*)([\d.]+)(.*)$/); if (!m || reduce) return;
    var pre = m[1], end = parseFloat(m[2]), dec = (m[2].split('.')[1] || '').length, post = m[3], done = false;
    b.textContent = pre + (0).toFixed(dec) + post;
    new IntersectionObserver(function (es, o) {
      if (!es[0].isIntersecting || done) return; done = true; o.disconnect();
      var s = performance.now();
      (function step(n) { var k = Math.min(1, (n - s) / 1400), e = 1 - Math.pow(1 - k, 4);
        b.textContent = pre + (end * e).toFixed(dec) + post; if (k < 1) requestAnimationFrame(step); })(s);
    }, { threshold: 0.6 }).observe(b);
  });

  // ---------- 3D point cloud (t-SNE style clusters) ----------
  var cv = document.getElementById('cloud');
  if (!cv) return;
  var ctx = cv.getContext('2d'), W, H, DPR = Math.min(window.devicePixelRatio || 1, 2);
  var COLORS = ['#2f4b7c', '#b5577a', '#3fa874', '#d9894a', '#7a5fb5', '#3a9bb8'];
  var DARK = ['#8fb0ee', '#e88fb2', '#63cf9b', '#eda968', '#ad95ea', '#66c4e0'], root = document.documentElement;
  var N = window.innerWidth < 820 ? 520 : 1100, P = [];
  var centers = COLORS.map(function (_, k) {
    var a = k / COLORS.length * Math.PI * 2;
    return [Math.cos(a) * 1.25, (Math.random() - 0.5) * 1.1, Math.sin(a) * 1.25];
  });
  function g() { return (Math.random() + Math.random() + Math.random() - 1.5) * 0.55; }
  for (var i = 0; i < N; i++) {
    var k = i % COLORS.length, c = centers[k];
    var home = [c[0] + g(), c[1] + g(), c[2] + g()];
    var s = Math.random() * Math.PI * 2, u = Math.acos(2 * Math.random() - 1), R = 2.6 + Math.random() * 1.2;
    P.push({ h: home, f: [R * Math.sin(u) * Math.cos(s), R * Math.sin(u) * Math.sin(s), R * Math.cos(u)], k: k, z: Math.random() * 1.5 + 0.6 });
  }
  var rotY = 0, rotX = -0.25, mx = 0, my = 0, tx = 0, ty = 0, form = 0;
  function size() {
    var r = cv.getBoundingClientRect(); W = r.width; H = r.height;
    cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  size(); window.addEventListener('resize', size);
  var px = -999, py = -999; window.addEventListener('pointermove', function (e) { var r = cv.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; tx = (e.clientX / window.innerWidth - 0.5); ty = (e.clientY / window.innerHeight - 0.5); });
  var t0 = performance.now();
  function frame(now) {
    var t = Math.max(0, now - t0) / 1000;  // the first frame can be stamped before t0
    var colors = root.getAttribute('data-theme') === 'dark' ? DARK : COLORS;
    form = Math.min(1, t / 2.2); var ease = 1 - Math.pow(1 - form, 3);      // clusters assemble on load
    var sc = Math.min(1, window.scrollY / (H * 0.9)); var spread = sc * sc;  // scatter on scroll
    mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
    rotY += reduce ? 0 : 0.0022; var ay = rotY + mx * 1.2, ax = rotX + my * 0.6;
    var cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
    ctx.clearRect(0, 0, W, H);
    var scale = Math.min(W, H) * (W < 820 ? 0.3 : 0.26), ox = W * (W < 820 ? 0.5 : 0.58), oy = H * 0.5;
    var pts = [];
    for (var i = 0; i < N; i++) {
      var p = P[i], m = ease * (1 - spread);
      var x = p.f[0] + (p.h[0] - p.f[0]) * m, y = p.f[1] + (p.h[1] - p.f[1]) * m, z = p.f[2] + (p.h[2] - p.f[2]) * m;
      y += Math.sin(t * 0.8 + i) * 0.015;
      var X = x * cy - z * sy, Z = x * sy + z * cy, Y = y * cx - Z * sx; Z = y * sx + Z * cx;
      var d = 4 / (4 + Z);
      var sx2 = ox + X * scale * d, sy2 = oy + Y * scale * d, dx = sx2 - px, dy = sy2 - py, dd = Math.sqrt(dx * dx + dy * dy), g = 0;
      if (g) { sx2 += dx / (dd + 1) * g * 26; sy2 += dy / (dd + 1) * g * 26; }
      pts.push([sx2, sy2, d, p, g]);
    }
    pts.sort(function (a, b) { return a[2] - b[2]; });
    for (var j = 0; j < pts.length; j++) {
      var q = pts[j], r = q[3].z * q[2] * 1.6 * (1 + q[4] * 1.4);
      ctx.globalAlpha = Math.max(0.12, Math.min(0.95, (q[2] - 0.55) * 1.4)) * (1 - spread * 0.7) * (W >= 820 && q[0] < W * 0.5 ? 0.45 : 1) + q[4] * 0.5;
      ctx.fillStyle = colors[q[3].k];
      ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
