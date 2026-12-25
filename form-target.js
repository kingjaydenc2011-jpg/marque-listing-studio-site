(function () {
  var TO = "marque.listingstudio@gmail.com";
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function show(el, ok, msg) {
    if (!el) return;
    el.className = "form-status" + (ok ? " ok" : " bad");
    el.textContent = msg;
  }

  function showWithMail(el, ok, before, after) {
    if (!el) return;
    el.className = "form-status" + (ok ? " ok" : " bad");
    el.textContent = "";
    el.appendChild(document.createTextNode(before));
    var a = document.createElement("a");
    a.href = "mailto:" + TO;
    a.textContent = TO;
    el.appendChild(a);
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
      var okMsg = "Your request is ready. Your email app should now open with it addressed to " + TO + ". Press send there to finish. If nothing opens, email the same details to " + TO + ". Nothing was sent from this page.";
      showWithMail(status, true, "Your request is ready. Your email app should now open with it addressed to ", ". Press send there to finish. If nothing opens, email the same details to " + TO + ". Nothing was sent from this page.");
      var conf = document.getElementById("requestConfirmation");
      if (formId === "requestForm" && conf) {
        conf.hidden = false;
        conf.innerHTML = "";
        var h = document.createElement("h3");
        h.textContent = "Request ready to send";
        var p = document.createElement("p");
        p.textContent = "Your email app should open with your request addressed to " + TO + ". Press send there to finish. Nothing was sent from this page.";
        var p2 = document.createElement("p");
        p2.style.marginTop = "8px";
        p2.appendChild(document.createTextNode("If nothing opened, email the same details to "));
        var a = document.createElement("a");
        a.href = link;
        a.textContent = "open the request email again";
        p2.appendChild(a);
        p2.appendChild(document.createTextNode(" or write to "));
        var a2 = document.createElement("a");
        a2.href = "mailto:" + TO;
        a2.textContent = TO;
        p2.appendChild(a2);
        p2.appendChild(document.createTextNode("."));
        conf.appendChild(h);
        conf.appendChild(p);
        conf.appendChild(p2);
      }
      window.location.href = link;
      void okMsg;
    });
  }

  function lines(obj, labels) {
    return labels.filter(function (k) { return obj[k]; }).map(function (k) { return k + ": " + obj[k]; }).join("\n");
  }

  handle("v2Form", "v2Status",
    { required: [{ name: "name", label: "your name" }, { name: "email", label: "your email" }, { name: "town", label: "your town and state" }], email: true, permission: true },
    function (b) {
      return { subject: "Start a listing request — " + (b.name || ""), body: lines(b, ["name", "brokerage", "email", "town", "package", "note"]) + "\n\nI own the photos I will send, or I have written permission to use them." };
    });

  handle("sampleForm", "sampleStatus",
    { required: [{ name: "name", label: "your name" }, { name: "email", label: "your email" }], email: true, permission: true },
    function (b) {
      return { subject: "Start a listing request — " + (b.name || ""), body: lines(b, ["name", "brokerage", "email", "phone", "town", "packageId", "note"]) + "\n\nI own the photos I will send, or I have written permission to use them." };
    });

  handle("requestForm", "requestStatus",
    { required: [{ name: "packageId", label: "a package" }, { name: "propertyAddress", label: "the property address" }, { name: "customerName", label: "your name" }, { name: "contact", label: "your email or phone" }], emailField: "contact", permission: false },
    function (b) {
      var skip = { companyWebsite: 1 };
      var text = Object.keys(b).filter(function (k) { return !skip[k] && b[k]; }).map(function (k) { return k + ": " + b[k]; }).join("\n");
      return { subject: "Listing package request - " + (b.customerName || ""), body: text + "\n\nPhotos: MARQUE asks for five photos (JPG, PNG or WebP, up to 25 MB each) by email after this request." };
    });

  // Preselect the package on request.html from ?package=graphics|complete|standard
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
