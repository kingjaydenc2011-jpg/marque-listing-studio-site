(function () {
  var TO = "marque.listingstudio@gmail.com";
  var ENDPOINT = "https://api.web3forms.com/submit";
  var ACCESS_KEY = "5c67c34d-5719-472d-9fd1-0cb5cf8c5428";
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var TIMEOUT_MS = 15000;

  function show(el, ok, msg) {
    if (!el) return;
    el.className = "form-status" + (ok ? " ok" : " bad");
    el.textContent = msg;
  }

  function clear(el) {
    if (!el) return;
    el.className = "form-status";
    el.textContent = "";
  }

  function showWithMail(el, ok, before, after, link, linkText) {
    if (!el) return;
    el.className = "form-status" + (ok ? " ok" : " bad");
    el.textContent = "";
    el.appendChild(document.createTextNode(before));
    if (link) {
      var a = document.createElement("a");
      a.href = link;
      a.textContent = linkText || "open the request email";
      el.appendChild(a);
    } else {
      var a2 = document.createElement("a");
      a2.href = "mailto:" + TO;
      a2.textContent = TO;
      el.appendChild(a2);
    }
    el.appendChild(document.createTextNode(after));
  }

  function markInvalid(form, names) {
    var first = null;
    var fields = form.querySelectorAll("input, select, textarea");
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      var bad = names.indexOf(f.name) !== -1;
      if (bad) {
        f.setAttribute("aria-invalid", "true");
        if (!first) first = f;
      } else {
        f.removeAttribute("aria-invalid");
      }
    }
    if (first && first.focus) first.focus();
  }

  function clearInvalid(form) {
    var fields = form.querySelectorAll("[aria-invalid]");
    for (var i = 0; i < fields.length; i++) fields[i].removeAttribute("aria-invalid");
  }

  function send(payload) {
    var controller = null;
    var timer = null;
    var options = {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload)
    };
    if (typeof AbortController === "function") {
      controller = new AbortController();
      options.signal = controller.signal;
    }
    return new Promise(function (resolve, reject) {
      timer = setTimeout(function () {
        if (controller) controller.abort();
        reject(new Error("timeout"));
      }, TIMEOUT_MS);
      fetch(ENDPOINT, options)
        .then(function (res) {
          return res.text().then(function (text) {
            return { ok: res.ok, text: text };
          });
        })
        .then(function (res) {
          clearTimeout(timer);
          var data = null;
          try { data = JSON.parse(res.text); } catch (e) {}
          var said = data && data.success !== undefined ? data.success : res.ok;
          if (said === true || said === "true") resolve(data);
          else reject(new Error((data && data.message) || "not sent"));
        })
        .catch(function (err) {
          clearTimeout(timer);
          reject(err);
        });
    });
  }

  function setBusy(btn, busy, label) {
    if (!btn) return;
    if (busy) {
      if (!btn.getAttribute("data-label")) btn.setAttribute("data-label", btn.textContent);
      btn.disabled = true;
      btn.textContent = label || "Sending...";
    } else {
      btn.disabled = false;
      if (btn.getAttribute("data-label")) btn.textContent = btn.getAttribute("data-label");
    }
  }

  function handle(formId, statusId, rules, build) {
    var form = document.getElementById(formId);
    var status = document.getElementById(statusId);
    if (!form) return;

    form.addEventListener("input", function () { clearInvalid(form); });
    form.addEventListener("change", function () { clearInvalid(form); });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var body = Object.fromEntries(new FormData(form).entries());
      var missing = [];
      var badEmail = false;
      var missingPerm = false;
      rules.required.forEach(function (r) {
        var v = (body[r.name] || "").toString().trim();
        if (!v) missing.push(r.label);
      });
      var eField = rules.emailField || "email";
      var eVal = (body[eField] || "").toString().trim();
      if (rules.email && body.email && !EMAIL_RE.test(body.email.toString().trim())) badEmail = true;
      if (rules.emailField && eVal.indexOf("@") !== -1 && !EMAIL_RE.test(eVal)) badEmail = true;
      if (rules.permission && !body.photoPermission) missingPerm = true;

      if (missing.length || badEmail || missingPerm) {
        var names = [];
        rules.required.forEach(function (r) { if (!(body[r.name] || "").toString().trim()) names.push(r.name); });
        if (badEmail) names.push(eField);
        if (missingPerm) names.push("photoPermission");
        markInvalid(form, names);
        var parts = [];
        if (missing.length) parts.push("Please add " + missing.join(", ") + ".");
        if (badEmail) parts.push("Please enter a valid email address, like name@example.com.");
        if (missingPerm) parts.push("Please confirm you own the photos or have written permission to use them.");
        show(status, false, parts.join(" "));
        return;
      }

      clearInvalid(form);
      var out = build(body);
      var link = "mailto:" + TO + "?subject=" + encodeURIComponent(out.subject) + "&body=" + encodeURIComponent(out.body);
      var btn = form.querySelector('button[type="submit"]');
      var conf = document.getElementById("requestConfirmation");

      if ((body.companyWebsite || "").toString().trim()) {
        show(status, true, "Request sent. MARQUE will reply by email.");
        return;
      }

      clear(status);
      setBusy(btn, true);

      send({
        access_key: ACCESS_KEY,
        subject: out.subject,
        from_name: "MARQUE website request",
        name: body.name || body.customerName || "",
        email: body.email || body.contact || "",
        message: out.body,
        botcheck: false
      }).then(function () {
        setBusy(btn, false);
        show(status, true, "Request sent. MARQUE will reply by email.");
        if (formId === "requestForm" && conf) {
          conf.hidden = false;
          conf.innerHTML = "";
          var h = document.createElement("h3");
          h.textContent = "Request sent";
          var p = document.createElement("p");
          p.textContent = "MARQUE will reply by email, asks for the photos then, and confirms the scope and price in writing before work starts.";
          conf.appendChild(h);
          conf.appendChild(p);
        }
      }).catch(function () {
        setBusy(btn, false);
        showWithMail(status, false, "Your request did not send. Check your connection and try again, or email the same details to ", ".", link, "open the request email");
      });
    });
  }

  function lines(obj, labels) {
    return labels.filter(function (k) { return obj[k]; }).map(function (k) { return k + ": " + obj[k]; }).join("\n");
  }

  handle("v2Form", "v2Status",
    { required: [{ name: "name", label: "your name" }, { name: "email", label: "your email" }, { name: "town", label: "your town and state" }], email: true, permission: true },
    function (b) {
      return { subject: "Start a listing request - " + (b.name || ""), body: lines(b, ["name", "brokerage", "email", "town", "package", "note"]) + "\n\nI own the photos I will send, or I have written permission to use them." };
    });

  handle("sampleForm", "sampleStatus",
    { required: [{ name: "name", label: "your name" }, { name: "email", label: "your email" }], email: true, permission: true },
    function (b) {
      return { subject: "Start a listing request - " + (b.name || ""), body: lines(b, ["name", "brokerage", "email", "phone", "town", "packageId", "note"]) + "\n\nI own the photos I will send, or I have written permission to use them." };
    });

  handle("requestForm", "requestStatus",
    { required: [{ name: "packageId", label: "a package" }, { name: "propertyAddress", label: "the property address" }, { name: "customerName", label: "your name" }, { name: "contact", label: "your email or phone" }], emailField: "contact", permission: false },
    function (b) {
      var skip = { companyWebsite: 1 };
      var text = Object.keys(b).filter(function (k) { return !skip[k] && b[k]; }).map(function (k) { return k + ": " + b[k]; }).join("\n");
      return { subject: "Listing package request - " + (b.customerName || ""), body: text + "\n\nPhotos: MARQUE asks for five photos (JPG, PNG or WebP, up to 25 MB each) by email after this request." };
    });

  try {
    var sel = document.getElementById("r-package");
    if (sel) {
      var m = /[?&]package=([^&#]+)/.exec(window.location.search);
      var want = m ? decodeURIComponent(m[1]).toLowerCase() : "";
      if (want) {
        for (var i = 0; i < sel.options.length; i++) {
          if (sel.options[i].value.toLowerCase() === want) { sel.selectedIndex = i; break; }
        }
      }
    }
  } catch (e) {}
})();
