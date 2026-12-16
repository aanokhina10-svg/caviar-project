/* =========================================================
   «Почём икра к Новому году?»
   Данные: средняя потребительская цена лососевой икры (руб./кг),
   последняя опубликованная точка — октябрь 2026 г.: 14 069,46 ₽/кг.
   ========================================================= */
(function () {
  "use strict";

  var PRICE_KG   = 14069.46;               // ₽ за килограмм, октябрь 2026
  var EGG_MASS_G = 0.145;                  // средняя масса одной икринки, г
  var JAR_G      = 200;                    // банка, г
  var JAR_KOP    = Math.round(PRICE_KG * JAR_G / 1000 * 100); // 281389 копеек = 2813,89 ₽

  var JAR_SRC    = "images/jar.webp";
  var BUTTER_POLY = [[360,66],[335,54],[309,63],[259,64],[252,73],[213,78],[190,90],[174,91],[171,99],[154,113],[149,135],[143,141],[142,149],[134,154],[133,164],[119,173],[100,202],[96,223],[88,230],[98,238],[95,268],[88,275],[77,276],[77,303],[72,309],[65,311],[68,336],[78,343],[79,349],[88,350],[95,357],[95,379],[88,390],[104,394],[127,394],[133,388],[151,387],[160,392],[164,389],[164,373],[169,367],[189,365],[202,359],[227,331],[228,321],[242,312],[242,306],[247,300],[258,298],[293,264],[306,262],[326,221],[332,216],[343,215],[344,208],[355,192],[374,177],[385,157],[389,141],[390,106],[362,85]];

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var body      = document.body;
  var stage     = document.getElementById("stage");
  var form      = document.getElementById("calc");
  var input     = document.getElementById("amount");
  var hint      = document.getElementById("hint");
  var result    = document.getElementById("result");
  var titleEl   = document.getElementById("resultText");
  var capEl     = document.getElementById("resultCaption");
  var sandwich  = document.getElementById("sandwich");
  var eggsLayer = document.getElementById("eggs");
  var jarsEl    = document.getElementById("jars");
  var live      = document.getElementById("live");
  var mascot    = document.getElementById("mascot");
  var handLayer = document.getElementById("handLayer");

  var NS = "http://www.w3.org/2000/svg";

  /* ---------- числовые формы ---------- */
  function plural(n, one, few, many) {
    var a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b === 1) return one;
    if (b >= 2 && b <= 4) return few;
    return many;
  }
  var rubles = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });

  /* ---------- разбор суммы ---------- */
  function parseAmount(raw) {
    var s = String(raw).replace(/[\s\u00A0\u202F\u2009]/g, "");
    if (s === "") return { error: "Введите сумму — например, 5 000." };
    if (/^-/.test(s)) return { error: "Сумма не может быть отрицательной." };
    if (!/^\d*([.,]\d*)?$/.test(s)) return { error: "Похоже, это не число. Введите сумму цифрами." };
    s = s.replace(",", ".");
    if (s === "." || s === "") return { error: "Похоже, это не число. Введите сумму цифрами." };
    var v = Number(s);
    if (!isFinite(v)) return { error: "Не получилось разобрать сумму." };
    return { value: v };
  }

  /* ---------- расчёт ---------- */
  function calculate(budget) {
    var kop = Math.round(budget * 100);                 // сравниваем целые копейки
    var jars = Math.floor(kop / JAR_KOP);
    if (jars >= 1) return { jars: jars };
    var eggs = Math.floor(budget * 1000 / (PRICE_KG * EGG_MASS_G));
    return { jars: 0, eggs: Math.max(0, eggs) };
  }

  /* =========================================================
     Банки
     ========================================================= */
  function jarWidth(n) {
    if (n <= 1) return 210;
    if (n <= 3) return 138;
    if (n <= 6) return 106;
    if (n <= 12) return 84;
    if (n <= 24) return 66;
    return 52;
  }

  function renderJars(n) {
    while (jarsEl.firstChild) jarsEl.removeChild(jarsEl.firstChild);
    if (n <= 0) return;
    jarsEl.style.setProperty("--jar-w", jarWidth(n) + "px");
    var step = Math.min(80, Math.max(7, 320 / n));
    var frag = document.createDocumentFragment();
    for (var i = 0; i < n; i++) {
      var img = document.createElement("img");
      img.className = "jars__img";
      img.src = JAR_SRC;
      img.alt = "";
      img.decoding = "async";
      img.style.animationDelay = Math.round(i * step) + "ms";
      frag.appendChild(img);
    }
    jarsEl.appendChild(frag);
  }

  /* =========================================================
     Икринки на масле: полигон поверхности + точное количество
     ========================================================= */
  var POLY = BUTTER_POLY;
  var BOUNDS = (function () {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (var i = 0; i < POLY.length; i++) {
      if (POLY[i][0] < x0) x0 = POLY[i][0];
      if (POLY[i][0] > x1) x1 = POLY[i][0];
      if (POLY[i][1] < y0) y0 = POLY[i][1];
      if (POLY[i][1] > y1) y1 = POLY[i][1];
    }
    return { x0: x0, y0: y0, x1: x1, y1: y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  })();

  function pointInPoly(x, y) {
    var inside = false, n = POLY.length;
    for (var i = 0, j = n - 1; i < n; j = i++) {
      var xi = POLY[i][0], yi = POLY[i][1], xj = POLY[j][0], yj = POLY[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }

  function distSeg(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
    var t = len ? ((px - ax) * dx + (py - ay) * dy) / len : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    var qx = ax + t * dx - px, qy = ay + t * dy - py;
    return Math.sqrt(qx * qx + qy * qy);
  }

  function edgeDistance(x, y) {
    var best = Infinity, n = POLY.length;
    for (var i = 0, j = n - 1; i < n; j = i++) {
      var d = distSeg(x, y, POLY[j][0], POLY[j][1], POLY[i][0], POLY[i][1]);
      if (d < best) best = d;
    }
    return best;
  }

  function lattice(r) {
    var step = 2 * r * 1.45;
    var rowH = step * Math.sqrt(3) / 2;
    var pts = [], row = 0, x, y, ok;
    var x0 = BOUNDS.x0 + r, x1 = BOUNDS.x1 - r;
    var y0 = BOUNDS.y0 + r, y1 = BOUNDS.y1 - r;
    if (x1 <= x0 || y1 <= y0) return pts;
    for (y = y0; y <= y1; y += rowH, row++) {
      var off = (row % 2) ? step / 2 : 0;
      for (x = x0 + off; x <= x1; x += step) {
        if (!pointInPoly(x, y)) continue;
        if (edgeDistance(x, y) < r) continue;
        pts.push([x, y]);
      }
    }
    return pts;
  }

  function seedRnd(seed) {
    var s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; };
  }

  function renderCaviar(eggCount) {
    while (eggsLayer.firstChild) eggsLayer.removeChild(eggsLayer.firstChild);
    if (!(eggCount > 0)) return 0;

    var n = Math.floor(eggCount);
    var lo = 0.45, hi = 9, best = null, i, mid, pts;
    for (i = 0; i < 26; i++) {
      mid = (lo + hi) / 2;
      pts = lattice(mid);
      if (pts.length >= n) { best = { r: mid, pts: pts }; lo = mid; } else { hi = mid; }
    }
    if (!best) {                       // не хватило даже минимального радиуса
      best = { r: 0.45, pts: lattice(0.45) };
      if (best.pts.length < n) {       // добираем сеткой с ещё меньшим шагом
        var tiny = [], s2 = 0.42, h2 = s2 * Math.sqrt(3) / 2, row = 0, x, y;
        for (y = BOUNDS.y0; y <= BOUNDS.y1; y += h2, row++) {
          for (x = BOUNDS.x0 + ((row % 2) ? s2 / 2 : 0); x <= BOUNDS.x1; x += s2) {
            if (pointInPoly(x, y)) tiny.push([x, y]);
          }
        }
        best = { r: 0.34, pts: tiny };
      }
    }

    var r = best.r;
    var chosen = best.pts.slice().sort(function (a, b) {
      var da = (a[0] - BOUNDS.cx) * (a[0] - BOUNDS.cx) + (a[1] - BOUNDS.cy) * (a[1] - BOUNDS.cy);
      var db = (b[0] - BOUNDS.cx) * (b[0] - BOUNDS.cx) + (b[1] - BOUNDS.cy) * (b[1] - BOUNDS.cy);
      return da - db;
    }).slice(0, n);

    var amp = r * 0.28;
    var rnd = seedRnd(n * 7919 + 13);
    var shadows = document.createDocumentFragment();
    var circles = document.createDocumentFragment();
    var drawn = 0;

    for (i = 0; i < chosen.length; i++) {
      var bx = chosen[i][0], by = chosen[i][1];
      var cx = bx + (rnd() - 0.5) * 2 * amp;
      var cy = by + (rnd() - 0.5) * 2 * amp;
      var rr = r * (0.94 + rnd() * 0.10);
      if (!pointInPoly(cx, cy) || edgeDistance(cx, cy) < rr) { cx = bx; cy = by; rr = r; }

      if (r >= 2.2) {
        var sh = document.createElementNS(NS, "circle");
        sh.setAttribute("cx", (cx + rr * 0.22).toFixed(2));
        sh.setAttribute("cy", (cy + rr * 0.3).toFixed(2));
        sh.setAttribute("r", (rr * 1.02).toFixed(2));
        sh.setAttribute("fill", "rgba(96,38,12,.16)");
        shadows.appendChild(sh);
      }

      var c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", cx.toFixed(2));
      c.setAttribute("cy", cy.toFixed(2));
      c.setAttribute("r", rr.toFixed(2));
      c.setAttribute("fill", "url(#caviarGrad)");
      c.setAttribute("data-egg", "1");
      if (r >= 2.6) {
        c.setAttribute("stroke", "rgba(126,20,8,.45)");
        c.setAttribute("stroke-width", (r * 0.13).toFixed(2));
      }
      circles.appendChild(c);

      if (r >= 3.4) {
        var hl = document.createElementNS(NS, "ellipse");
        hl.setAttribute("cx", (cx - rr * 0.3).toFixed(2));
        hl.setAttribute("cy", (cy - rr * 0.34).toFixed(2));
        hl.setAttribute("rx", (rr * 0.3).toFixed(2));
        hl.setAttribute("ry", (rr * 0.22).toFixed(2));
        hl.setAttribute("fill", "rgba(255,236,214,.7)");
        circles.appendChild(hl);
      }
      drawn++;
    }

    eggsLayer.appendChild(shadows);
    eggsLayer.appendChild(circles);
    return drawn;
  }

  /* ---------- переключение макета с FLIP ---------- */
  function setState(state) {
    if (stage.getAttribute("data-state") === state) return;
    var panel = document.getElementById("panel");
    var panelRect = panel.getBoundingClientRect();
    stage.setAttribute("data-state", state);
    var nextRect = panel.getBoundingClientRect();
    var dx = panelRect.left - nextRect.left + (state === "jars" ? -18 : 14);
    var dy = panelRect.top - nextRect.top;
    if (!reduce && (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5)) {
      panel.animate(
        [{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "translate(0,0)" }],
        { duration: 820, easing: "cubic-bezier(.22,.8,.24,1)" }
      );
    }
  }

  /* ---------- вывод результата ---------- */
  var pendingCelebrate=false, reaction=[];
  function celebratePurchase(success){
    if(reduce) return;
    pendingCelebrate=success && !mascot.classList.contains('mascot--corner');
    if(pendingCelebrate || (!success && !reaction.length)) return;
    const layers=[mascot,handLayer,document.getElementById('handLayerR')];
    const start=layers.map(el=>getComputedStyle(el).transform);
    reaction.forEach(a=>a.cancel());
    const d=mascot.offsetWidth*.72*.954;
    const poses=success?[[.05,0,.025,0,1.06,.93,8],[.13,-.0225,-.26,-4,.96,1.07,-24],[.22,0,0,3,1.07,.93,6],[.28,0,0,2,1.02,.98,0],[.37,.027,-.239,5,.97,1.06,-24],[.46,0,0,-3,1.06,.94,6],[.52,0,0,-2,1.02,.98,0],[.61,-.027,-.26,-5,.96,1.07,-24],[.70,0,0,3,1.07,.93,5],[.77,0,0,1,1.02,.98,0],[.86,.018,-.13,2,.98,1.03,-18],[.94,0,0,-1,1.03,.97,3]]:[];
    poses.push([1,0,0,0,1,1,0]);
    const current=layers.map((el,i)=>el.animate([{offset:0,transform:start[i]},...poses.map(([offset,x,y,r,w,h,angle])=>({offset,transform:i?`rotate(${i===1?angle:-angle}deg)`:`translate(${x*d}px,${y*d}px) rotate(${r}deg) scale(${.72*w},${.72*h})`,easing:'ease-in-out'}))],{duration:success?2500:280}));
    reaction=current;
    current[0].onfinish=()=>{if(reaction===current) reaction=[];};
  }

  function showResult(budget) {
    var res = calculate(budget);
    var text, plain, caption = "";

    if (res.jars > 0) {
      var word = plural(res.jars, "банку", "банки", "банок");
      text  = 'Поздравляем! Вы купили <b>' + rubles.format(res.jars) + " " + word + "</b> красной икры";
      plain = "Поздравляем! Вы купили " + res.jars + " " + word + " красной икры";
      setState("jars");
      renderCaviar(0);
      sandwich.classList.remove("is-on");
      renderJars(res.jars);
      celebratePurchase(true);
      capEl.textContent = "";
      capEl.hidden = true;
    } else {
      var eggs = res.eggs;
      var word2 = plural(eggs, "икринку", "икринки", "икринок");
      text  = "Вы можете себе позволить <b>" + rubles.format(eggs) + " " + word2 + "</b>";
      plain = "Вы можете себе позволить " + eggs + " " + word2;
      caption = "Оценка по средней массе 0,145 г на икринку";
      setState("eggs");
      renderJars(0);
      celebratePurchase(false);
      capEl.textContent = caption;
      capEl.hidden = false;
      renderCaviar(eggs);
      sandwich.classList.remove("is-on");
      void sandwich.offsetWidth;   // перезапускаем появление при повторном расчёте
      sandwich.classList.add("is-on");
    }

    titleEl.innerHTML = text;
    result.classList.add("is-on");
    live.textContent = plain + (caption ? ". " + caption : "");
  }

  /* ---------- отправка ---------- */
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var parsed = parseAmount(input.value);
    if (parsed.error) {
      hint.textContent = parsed.error;
      hint.classList.add("is-on");
      input.setAttribute("aria-invalid", "true");
      return;
    }
    hint.textContent = "";
    hint.classList.remove("is-on");
    input.removeAttribute("aria-invalid");
    showResult(parsed.value);
  });

  input.addEventListener("input", function () {
    if (hint.classList.contains("is-on")) {
      hint.classList.remove("is-on");
      input.removeAttribute("aria-invalid");
    }
  });

  /* ---------- интро ---------- */
  function reveal() {
    body.classList.remove("intro");
  }

  function runIntro() {
    var rect = mascot.getBoundingClientRect();
    var cx = window.innerWidth / 2 - (rect.left + rect.width / 2);
    var cy = window.innerHeight * 0.40 - (rect.top + rect.height / 2);
    var at = function (x, y) { return "translate(" + x + "px," + y + "px)"; };

    var hop = mascot.animate([
      { transform: at(-window.innerWidth * 0.85, 46) + " rotate(-26deg)" },
      { transform: at(cx, cy - 30) + " rotate(-5deg)", offset: 0.66 },
      { transform: at(cx, cy) + " rotate(0deg)" }
    ], { duration: 840, easing: "cubic-bezier(.2,.86,.25,1)", fill: "forwards" });

    var jelly = mascot.animate([
      { transform: at(cx, cy) + " scale(1,1)" },
      { transform: at(cx, cy + 5) + " scale(1.09,.91)", offset: 0.18 },
      { transform: at(cx, cy - 7) + " scale(.93,1.09)", offset: 0.44 },
      { transform: at(cx, cy + 3) + " scale(1.04,.96)", offset: 0.68 },
      { transform: at(cx, cy) + " scale(1,1)" }
    ], { duration: 780, easing: "ease-in-out" });

    var wave = handLayer.animate([
      { transform: "rotate(0deg)" },
      { transform: "rotate(-27deg)", offset: 0.14 },
      { transform: "rotate(5deg)",   offset: 0.28 },
      { transform: "rotate(-27deg)", offset: 0.46 },
      { transform: "rotate(5deg)",   offset: 0.60 },
      { transform: "rotate(-27deg)", offset: 0.78 },
      { transform: "rotate(0deg)",   offset: 1 }
    ], { duration: 1180, delay: 950, easing: "ease-in-out", fill: "both" });

    hop.finished.then(function () {
      return new Promise(function (r) { setTimeout(r, 1250); });
    }).then(function () {
      return mascot.animate([
        { transform: at(cx, cy) + " rotate(0deg) scale(1)" },
        { transform: at(cx - 12, cy - 18) + " rotate(-9deg) scale(1)" },
        { transform: at(cx - 22, cy) + " rotate(-15deg) scale(1)" }
      ], { duration: 320, easing: "ease-in-out", fill: "forwards" }).finished;
    }).then(function () {
      return mascot.animate([
        { transform: at(cx - 22, cy) + " rotate(-15deg) scale(1)" },
        { transform: at(cx * 0.34, cy * 0.16) + " rotate(-210deg) scale(.87)", offset: 0.62 },
        { transform: at(0, 0) + " rotate(-368deg) scale(.72)" }
      ], { duration: 1020, easing: "cubic-bezier(.48,.03,.42,1)", fill: "forwards" }).finished;
    }).then(function () {
      mascot.classList.add("mascot--corner");
      var anims = mascot.getAnimations();
      for (var i = 0; i < anims.length; i++) anims[i].cancel();
      wave.cancel();
      handLayer.style.transform = "";
      reveal();
      if(pendingCelebrate) celebratePurchase(true);
    });
  }

  /* ---------- старт ---------- */
  if (reduce) {
    body.classList.remove("intro");
    mascot.classList.add("mascot--corner");
  } else {
    runIntro();
    setTimeout(reveal, 6200);   // страховка, если анимации не доедут
  }
})();
