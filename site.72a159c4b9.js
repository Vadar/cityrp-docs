/* CityRP documentation site: search (loaded on first use; "/" focuses it), copy buttons, ?q= prefill. */
(function () {
  var body = document.body;
  var ROOT = body.getAttribute("data-root") || "";
  var INDEX = body.getAttribute("data-search") || "";
  var input = document.getElementById("search-input");
  var list = document.getElementById("search-results");
  var index = null, loading = false, active = -1;

  function escapeHtml(text) {
    return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function load() {
    if (index || loading || !INDEX) { return; }
    loading = true;
    var script = document.createElement("script");
    script.src = ROOT + INDEX;
    script.onload = function () { index = window.CITYRP_SEARCH || []; loading = false; render(); };
    script.onerror = function () { loading = false; list.innerHTML = "<li><p>Search index unavailable.</p></li>"; list.hidden = false; };
    document.head.appendChild(script);
  }

  // Lower is better: exact name, prefix, word start, anywhere in the name, then the description only.
  function score(entry, query) {
    var name = entry.n.toLowerCase();
    if (name === query) { return 0; }
    if (name.lastIndexOf(query, 0) === 0) { return 1; }
    var at = name.indexOf(query);
    if (at > 0) { return /[\s._\-\/]/.test(name.charAt(at - 1)) ? 2 : 3; }
    return (entry.d || "").toLowerCase().indexOf(query) >= 0 ? 4 : -1;
  }

  function render() {
    if (!input || !list) { return; }
    var query = input.value.trim().toLowerCase();
    active = -1;
    if (!query) { list.hidden = true; list.innerHTML = ""; return; }
    if (!index) { return; }
    var hits = [];
    for (var i = 0; i < index.length; i++) {
      var rank = score(index[i], query);
      if (rank >= 0) { hits.push([rank, index[i].n.length, index[i]]); }
    }
    hits.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    list.innerHTML = hits.slice(0, 25).map(function (hit) {
      var e = hit[2];
      return '<li><a href="' + ROOT + e.u + '"><span class="hit-name">' + escapeHtml(e.n)
        + (e.d ? '<span class="hit-desc">' + escapeHtml(e.d) + "</span>" : "")
        + '</span><span class="hit-kind">' + escapeHtml(e.k) + "</span></a></li>";
    }).join("") || "<li><p>No matches.</p></li>";
    list.hidden = false;
  }

  function move(step) {
    var links = list.querySelectorAll("a");
    if (!links.length) { return; }
    if (active >= 0) { links[active].classList.remove("active"); }
    active = (active + step + links.length) % links.length;
    links[active].classList.add("active");
    links[active].scrollIntoView({ block: "nearest" });
  }

  if (input && list) {
    input.addEventListener("focus", load);
    input.addEventListener("input", function () { load(); render(); });
    input.addEventListener("keydown", function (event) {
      if (event.key === "Escape") { input.value = ""; render(); input.blur(); }
      else if (event.key === "ArrowDown") { event.preventDefault(); move(1); }
      else if (event.key === "ArrowUp") { event.preventDefault(); move(-1); }
      else if (event.key === "Enter") {
        var links = list.querySelectorAll("a");
        var target = links[active >= 0 ? active : 0];
        if (target) { window.location.href = target.href; }
      }
    });
    document.addEventListener("click", function (event) {
      if (!list.contains(event.target) && event.target !== input) { list.hidden = true; }
    });
    // "/" jumps to the box unless the reader is typing somewhere already.
    document.addEventListener("keydown", function (event) {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) { return; }
      var el = document.activeElement;
      if (el && (el.isContentEditable || /^(input|textarea|select)$/i.test(el.tagName))) { return; }
      event.preventDefault();
      input.focus();
      input.select();
    });
    var q = new URLSearchParams(window.location.search).get("q");
    if (q) { input.value = q; load(); input.focus(); }
  }

  // Copy buttons: every code block, and every signature.
  function addCopy(container, textOf) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "copy-btn";
    button.textContent = "Copy";
    button.addEventListener("click", function () {
      var text = textOf();
      var done = function () {
        button.textContent = "Copied";
        button.classList.add("done");
        setTimeout(function () { button.textContent = "Copy"; button.classList.remove("done"); }, 1400);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {});
      } else {
        var area = document.createElement("textarea");
        area.value = text;
        document.body.appendChild(area);
        area.select();
        try { document.execCommand("copy"); done(); } catch (e) { /* nothing to do */ }
        document.body.removeChild(area);
      }
    });
    container.appendChild(button);
  }
  Array.prototype.forEach.call(document.querySelectorAll(".content pre"), function (pre) {
    addCopy(pre, function () { return (pre.querySelector("code") || pre).innerText; });
  });
  Array.prototype.forEach.call(document.querySelectorAll(".member-head"), function (head) {
    var sig = head.querySelector(".member-sig");
    if (sig) { addCopy(head, function () { return sig.innerText; }); }
  });
})();
