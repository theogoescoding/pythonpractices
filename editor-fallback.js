// The code editor (CodeMirror 5.65.16) is served by this site, from vendor/codemirror/. This runs straight after those
// three scripts (practice.html, exam.html): whatever didn't load is fetched from the CDN instead, before the rest of
// the page's scripts run (document.write keeps the order). If both fail, the pages use a plain text box.
// The stylesheet has its own fallback on its <link>.
(function () {
  var CDN = "https://cdn.jsdelivr.net/npm/codemirror@5.65.16/";
  var cm = typeof CodeMirror === "function" ? CodeMirror : null;
  var missing = [];
  if (!cm) missing.push("lib/codemirror.min.js");
  if (!cm || !cm.modes.python) missing.push("mode/python/python.min.js");
  if (!cm || !cm.prototype.findMatchingBracket) missing.push("addon/edit/matchbrackets.min.js");
  for (var i = 0; i < missing.length; i++) document.write('<script src="' + CDN + missing[i] + '"><\/script>');
})();
