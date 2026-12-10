// Staging interactions only — real wiring lands in the Next.js port.
(function () {
  if (location.search.indexOf("shot") > -1) document.documentElement.classList.add("shot-mode");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Header bracket rotator: [ EDUCATION ] -> [ RESEARCH ] ...
  var words = ["EDUCATION", "RESEARCH", "INNOVATION", "RESPONSIBLE AI"];
  var bw = document.getElementById("bracket-word");
  if (bw && !reduce) {
    var i = 0;
    setInterval(function () {
      bw.classList.add("flip");
      setTimeout(function () {
        i = (i + 1) % words.length;
        bw.textContent = words[i];
        bw.classList.remove("flip");
      }, 320);
    }, 2600);
  }

  // Menu overlay
  var menu = document.getElementById("menu");
  var openBtn = document.getElementById("menu-open");
  var closeBtn = document.getElementById("menu-close");
  function openMenu() { menu.hidden = false; closeBtn.focus(); }
  function closeMenu() { menu.hidden = true; openBtn.focus(); }
  openBtn.addEventListener("click", openMenu);
  closeBtn.addEventListener("click", closeMenu);
  menu.addEventListener("click", function (e) { if (e.target === menu) closeMenu(); });
  menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", closeMenu); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !menu.hidden) closeMenu();
  });

  // Starfield
  var canvas = document.getElementById("stars");
  if (canvas) {
    var ctx = canvas.getContext("2d");
    var stars = [];
    function size() {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      stars = [];
      var n = Math.min(220, Math.floor(canvas.width / 7));
      for (var k = 0; k < n; k++) {
        stars.push({ x: Math.random() * canvas.width, y: Math.random() * canvas.height, r: Math.random() * 1.4 + 0.3, p: Math.random() * Math.PI * 2 });
      }
      draw(0);
    }
    function draw(t) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (var k = 0; k < stars.length; k++) {
        var s = stars[k];
        var a = reduce ? 0.75 : 0.45 + 0.4 * Math.sin(t / 900 + s.p);
        ctx.globalAlpha = Math.max(0.08, a);
        ctx.fillStyle = "#DCE6FF";
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    size();
    window.addEventListener("resize", size);
    if (!reduce) {
      (function loop(t) { draw(t); requestAnimationFrame(loop); })(0);
    }
  }

  // Reveal on scroll
  var items = document.querySelectorAll(".rv");
  if (reduce || !("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  }

  // Showcase reel buttons
  var reel = document.getElementById("reel");
  function step(dir) {
    if (!reel) return;
    reel.scrollBy({ left: dir * Math.min(560, reel.clientWidth * 0.8), behavior: reduce ? "auto" : "smooth" });
  }
  var prev = document.getElementById("reel-prev"), next = document.getElementById("reel-next");
  if (prev) prev.addEventListener("click", function () { step(-1); });
  if (next) next.addEventListener("click", function () { step(1); });

  // Lightbox
  var dlg = document.getElementById("lightbox");
  var dlgImg = document.getElementById("lightbox-img");
  var dlgCap = document.getElementById("lightbox-cap");
  var dlgClose = document.getElementById("lightbox-close");
  document.querySelectorAll(".reel button[data-full]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var src = btn.getAttribute("data-full");
      dlgImg.onerror = function () { dlgImg.onerror = null; dlgImg.src = btn.getAttribute("data-fallback"); };
      dlgImg.src = src;
      dlgImg.alt = btn.getAttribute("data-cap") || "";
      dlgCap.textContent = btn.getAttribute("data-cap") || "";
      if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
      dlgClose.focus();
    });
  });
  dlgClose.addEventListener("click", function () { dlg.close(); });

  // Subscribe (staging only)
  var form = document.getElementById("subscribe-form");
  var note = document.getElementById("subscribe-note");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    note.textContent = "Staging copy — subscription backend wires up in the Next.js build. Your email was not sent anywhere.";
    note.classList.add("ok");
  });

  document.getElementById("year").textContent = new Date().getFullYear();
})();
