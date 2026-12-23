// Browser storage: the theme, and for the prototype records in localStorage and uploaded files in IndexedDB.
// Change the version when the shape of the data changes, so old saves are ignored.
const DATA_KEY = 'uims.data.v1'
const USER_KEY = 'uims.userId'

const attempt = (fn) => {
  try { return fn() } catch { return null } // storage can be blocked or full
}

// ---- Records -------------------------------------------------------------
const parse = (text) => attempt(() => JSON.parse(text))

export const loadData = () => parse(attempt(() => localStorage.getItem(DATA_KEY)))
export const saveData = (data) => attempt(() => localStorage.setItem(DATA_KEY, JSON.stringify(data)))
export const clearData = () => attempt(() => localStorage.removeItem(DATA_KEY))

// Calls back when another tab saves (or, with null, resets) the data
export function onDataChange(callback) {
  const handle = (e) => {
    if (e.key === DATA_KEY || e.key === null) callback(parse(e.newValue))
  }
  window.addEventListener('storage', handle)
  return () => window.removeEventListener('storage', handle)
}

// ---- Logged-in user ------------------------------------------------------
// Each tab keeps its own user, so two roles can be open side by side.
// A new tab starts with whoever logged in last. '' means logged out in this tab.
export const loadUserId = () =>
  attempt(() => sessionStorage.getItem(USER_KEY) ?? localStorage.getItem(USER_KEY)) || null

export function saveUserId(id) {
  attempt(() => sessionStorage.setItem(USER_KEY, id || ''))
  attempt(() => (id ? localStorage.setItem(USER_KEY, id) : localStorage.removeItem(USER_KEY)))
}

// ---- Theme ---------------------------------------------------------------
const THEME_KEY = 'uims.theme' // also read by public/theme.js
export const loadTheme = () => attempt(() => localStorage.getItem(THEME_KEY))
export const saveTheme = (choice) => attempt(() => localStorage.setItem(THEME_KEY, choice))

// ---- Uploaded files ------------------------------------------------------
const STORE = 'files'

function withFiles(mode, run) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('uims', 1)
    open.onupgradeneeded = () => open.result.createObjectStore(STORE)
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction(STORE, mode)
      const request = run(tx.objectStore(STORE))
      tx.oncomplete = () => { db.close(); resolve(request.result) }
      tx.onerror = tx.onabort = () => { db.close(); reject(tx.error) }
    }
  })
}

export const saveFile = (id, blob) => withFiles('readwrite', (s) => s.put(blob, id))
export const loadFile = (id) => withFiles('readonly', (s) => s.get(id))
export const deleteFile = (id) => withFiles('readwrite', (s) => s.delete(id))
export const clearFiles = () => withFiles('readwrite', (s) => s.clear())
