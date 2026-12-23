// Runs before the page is drawn, so a dark page never flashes white first.
// It is a separate file because the site's security rules block scripts written inside the page.
// src/lib/theme.js takes over from here; keep the key and the rule the same in both.
(function () {
  var choice = null
  try { choice = localStorage.getItem('uims.theme') } catch { /* storage can be blocked */ }
  var dark = choice === 'dark' || (choice !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
})()
