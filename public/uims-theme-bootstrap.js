// Runs before the page is drawn so dark mode never flashes white first.
(function () {
  var choice = null
  try { choice = localStorage.getItem('uims.theme') } catch { /* storage may be blocked */ }
  var dark = choice === 'dark' || (choice !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)
  var root = document.documentElement
  root.setAttribute('data-theme', dark ? 'dark' : 'light')
  root.classList.toggle('dark', dark)
  root.style.colorScheme = dark ? 'dark' : 'light'
})()
