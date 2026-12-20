/* Small, quiet animations shared by every page.
   - Footer: today's real moon phase
   - Stats count up when they scroll into view
   - Application progress waxes like the moon
   - Sound-wave doodles gently pulse
   - Notebook diagrams trace themselves in
   Anyone with "reduce motion" turned on sees the finished state, no movement. */
(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  var css =
    ".moon-today{display:flex;align-items:center;gap:12px;margin-top:6px}" +
    ".moon-today svg{width:30px;height:30px;flex:none}" +
    ".moon-today span{display:block}" +
    ".af-moons{display:flex;justify-content:center;gap:14px;padding:18px 0 0}" +
    ".af-moons svg{width:22px;height:22px;transition:opacity .4s,transform .4s;opacity:.35}" +
    ".af-moons svg.on{opacity:1;transform:scale(1.08)}" +
    ".af-moons svg path{transition:opacity .4s}.af-moons svg:not(.on) path{opacity:0}" +
    ".af-progress{display:none!important}" +
    "@keyframes dl-pulse{0%,100%{transform:scaleY(.55)}50%{transform:scaleY(1)}}" +
    ".dl-wave line{transform-box:fill-box;transform-origin:center;animation:dl-pulse 1.6s ease-in-out infinite}" +
    ".dl-paused .dl-wave line,.dl-wave.dl-paused line{animation-play-state:paused}" +
    ".dl-trace{transition:stroke-dashoffset 2.2s cubic-bezier(.45,.05,.25,1)}" +
    ".dl-fade{opacity:0;transition:opacity .8s ease 1.6s}.dl-fade.dl-in{opacity:1}";
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  function onVisible(el, fn, margin) {
    if (!("IntersectionObserver" in window)) return fn();
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(); } });
    }, { rootMargin: margin || "0px 0px -15% 0px" });
    io.observe(el);
  }

  /* A moon at a given phase (0 = new, .5 = full, 1 = new again). */
  function moon(phase, lit, dark) {
    lit = lit || "currentColor"; dark = dark || "none";
    var r = 10, c = 12, f = Math.cos(phase * 2 * Math.PI); // 1 new, -1 full
    var waxing = phase < 0.5, rx = Math.abs(f) * r;
    var sweepOuter = waxing ? 1 : 0;
    var sweepInner = (f > 0) === waxing ? 0 : 1;
    var d = "M" + c + " " + (c - r) +
      " A" + r + " " + r + " 0 0 " + sweepOuter + " " + c + " " + (c + r) +
      " A" + rx.toFixed(2) + " " + r + " 0 0 " + sweepInner + " " + c + " " + (c - r) + "Z";
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="' + dark +
      '" stroke="currentColor" stroke-width="1"/><path d="' + d + '" fill="' + lit + '"/></svg>';
  }

  /* 1. Today's moon in the footer */
  (function () {
    var brand = document.querySelector(".site-foot .brand");
    if (!brand) return;
    var syn = 29.530588853, ref = Date.UTC(2000, 0, 6, 18, 14) / 864e5;
    var age = ((Date.now() / 864e5 - ref) % syn + syn) % syn, p = age / syn;
    var names = [[0.0339, "New moon"], [0.2161, "Waxing crescent"], [0.2839, "First quarter"], [0.4661, "Waxing gibbous"],
      [0.5339, "Full moon"], [0.7161, "Waning gibbous"], [0.7839, "Last quarter"], [0.9661, "Waning crescent"], [1.01, "New moon"]];
    var name = names.filter(function (n) { return p < n[0]; })[0][1];
    var lit = Math.round((1 - Math.cos(p * 2 * Math.PI)) / 2 * 100);
    var el = document.createElement("div");
    el.className = "moon-today";
    el.title = lit + "% illuminated";
    el.innerHTML = moon(p, "#392820") + '<div><span class="mo">Tonight’s moon</span><span class="hd" style="font-size:24px;line-height:1.1">' +
      name.toLowerCase() + "</span></div>";
    /* Southern hemisphere sees the moon mirrored (waxing is lit on the left). */
    var tz = "";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    if (/^(Australia|Antarctica|Pacific\/(Auckland|Chatham|Fiji|Tongatapu|Apia|Noumea|Efate)|America\/(Argentina|Santiago|Sao_Paulo|Montevideo|Asuncion|La_Paz|Lima)|Africa\/(Johannesburg|Maputo|Harare|Windhoek|Gaborone|Lusaka)|Indian\/(Mauritius|Reunion))/.test(tz)) {
      el.querySelector("svg").style.transform = "scaleX(-1)";
    }
    var soc = brand.querySelector(".socials");
    if (soc) brand.insertBefore(el, soc); else brand.appendChild(el);
  })();

  /* 2. Stats count up */
  document.querySelectorAll(".home-credentials strong, .facts strong, #about .ab2 li strong, #about.ab2 li strong").forEach(function (el) {
    var m = el.textContent.match(/^([\d,]+)(.*)$/);
    if (!m) return;
    var target = parseInt(m[1].replace(/,/g, ""), 10), rest = m[2], comma = m[1].indexOf(",") > -1;
    var fmt = function (n) { return (comma ? n.toLocaleString("en-AU") : String(n)) + rest; };
    if (reduce) return;
    el.style.fontVariantNumeric = "tabular-nums";
    el.textContent = fmt(0);
    onVisible(el, function () {
      var t0 = performance.now(), dur = 1400;
      (function tick(t) {
        var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = fmt(Math.round(target * e));
        if (k < 1) requestAnimationFrame(tick);
      })(t0);
    }, el.closest(".facts-bar") ? "0px" : undefined);
  });

  /* 3. Application progress waxes like the moon */
  (function () {
    var bar = document.querySelector(".af-progress span");
    if (!bar) return;
    var phases = [0.125, 0.25, 0.375, 0.5];
    var row = document.createElement("div");
    row.className = "af-moons";
    row.setAttribute("aria-hidden", "true");
    row.innerHTML = phases.map(function (p) { return moon(p, "#392820"); }).join("");
    bar.parentNode.parentNode.insertBefore(row, bar.parentNode.nextSibling);
    var moons = row.querySelectorAll("svg");
    var sync = function () {
      var w = parseFloat(bar.style.width) || 0, n = Math.round(w / 100 * moons.length);
      moons.forEach(function (m, i) { m.classList.toggle("on", i < n); });
    };
    new MutationObserver(sync).observe(bar, { attributes: true, attributeFilter: ["style"] });
    sync();
  })();

  /* 4. Sound-wave doodles pulse */
  document.querySelectorAll("svg path").forEach(function (path) {
    var d = path.getAttribute("d") || "";
    if (d.indexOf("M4 30v0M12 25v10") !== 0) return;
    var svg = path.ownerSVGElement, g = path.parentNode, ns = "http://www.w3.org/2000/svg";
    svg.classList.add("dl-wave");
    d.match(/M[\d.]+ [\d.]+v[\d.]+/g).forEach(function (seg, i) {
      var n = seg.match(/[\d.]+/g).map(Number), line = document.createElementNS(ns, "line");
      line.setAttribute("x1", n[0]); line.setAttribute("x2", n[0]);
      line.setAttribute("y1", n[1]); line.setAttribute("y2", n[1] + Math.max(n[2], 0.5));
      if (!reduce) line.style.animationDelay = (-((i * 0.37) % 1.6)).toFixed(2) + "s";
      else line.style.animation = "none";
      g.appendChild(line);
    });
    g.removeChild(path);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { svg.classList.toggle("dl-paused", !e.isIntersecting); });
      }).observe(svg);
    }
  });

  /* 5. Notebook diagrams trace themselves in */
  if (!reduce) {
    document.querySelectorAll(".notebook figure, .science-margin figure, .sheet .yr").forEach(function (fig, fi) {
      var shapes = fig.querySelectorAll("path, ellipse, circle, polyline, line, rect");
      var texts = fig.querySelectorAll("text, figcaption");
      shapes.forEach(function (s) {
        var len;
        try { len = s.getTotalLength(); } catch (e) { return; }
        if (!len) return;
        s.style.strokeDasharray = len;
        s.style.strokeDashoffset = len;
        if (s.getAttribute("fill") && s.getAttribute("fill") !== "none") s.dataset.dlFill = "1", s.style.fillOpacity = 0;
      });
      texts.forEach(function (t) { t.classList.add("dl-fade"); });
      onVisible(fig, function () {
        setTimeout(function () {
          shapes.forEach(function (s, i) {
            s.classList.add("dl-trace");
            s.style.transitionDelay = (i * 0.12) + "s";
            requestAnimationFrame(function () { s.style.strokeDashoffset = 0; });
            if (s.dataset.dlFill) { s.style.transition += ",fill-opacity .6s ease 1.8s"; s.style.fillOpacity = 1; }
          });
          texts.forEach(function (t) { t.classList.add("dl-in"); });
        }, fi * 350);
      });
    });
  }
})();
