(function () {
  var TO = "marque.listingstudio@gmail.com";
  function show(el, ok, msg) { if (!el) return; el.className = "form-status" + (ok ? " ok" : " bad"); el.textContent = msg; }
  function handle(formId, statusId, build) {
    var form = document.getElementById(formId); var status = document.getElementById(statusId);
    if (!form) return;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var body = Object.fromEntries(new FormData(form).entries());
      if (formId === "v2Form" && (!body.name || !body.email || !body.town)) { show(status, false, "Please add your name, email and town so we can reply."); return; }
      if (formId !== "requestForm" && !body.photoPermission) { show(status, false, "Please confirm you own the photos or have written permission to use them."); return; }
      if (formId === "requestForm" && (!body.customerName || !body.email)) { show(status, false, "Please add your name and email so we can reply."); return; }
      var out = build(body);
      var link = "mailto:" + TO + "?subject=" + encodeURIComponent(out.subject) + "&body=" + encodeURIComponent(out.body);
      window.location.href = link;
      show(status, true, "Your email app should now open with this request ready to send to " + TO + ". If nothing opens, email the same details to " + TO + ". Nothing was sent from this page.");
    });
  }
  function lines(obj, labels) {
    return labels.filter(function (k) { return obj[k]; }).map(function (k) { return k + ": " + obj[k]; }).join("\n");
  }
  handle("v2Form", "v2Status", function (b) {
    return { subject: "Free sample flyer request — " + (b.name || ""), body: lines(b, ["name", "brokerage", "email", "town", "package", "note"]) + "\n\nI own the photos I will send, or I have written permission to use them." };
  });
  handle("sampleForm", "sampleStatus", function (b) {
    return { subject: "Free sample flyer request — " + (b.name || ""), body: lines(b, ["name", "brokerage", "email", "phone", "town", "packageId", "note"]) + "\n\nI own the photos I will send, or I have written permission to use them." };
  });
  handle("requestForm", "requestStatus", function (b) {
    var skip = { photos: 1, companyWebsite: 1, photoPermission: 1 };
    var text = Object.keys(b).filter(function (k) { return !skip[k] && b[k]; }).map(function (k) { return k + ": " + b[k]; }).join("\n");
    return { subject: "Listing package request — " + (b.customerName || ""), body: text + "\n\nPhotos: I will send up to 12 photos (JPG, PNG or WebP, up to 25 MB each) in my reply.\n\nI own the photos I will send, or I have written permission to use them." };
  });
})();
