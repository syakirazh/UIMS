import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { initialData, TODAY, demoAccounts } from '../data/mockData'
import { findSignInUser, publicStats, runAction } from '../../shared/rules'
import { uid } from '../lib/helpers'
import {
  loadData, saveData, clearData, onDataChange, loadUserId, saveUserId, saveFile, deleteFile, clearFiles,
} from '../lib/storage'
import { useAppView } from './useAppView'

// Saved data that is damaged is ignored; lists missing from an older save start from the demo data
const usable = (saved) => {
  if (!saved || typeof saved !== 'object') return null
  const merged = { ...initialData, ...saved }
  return Object.keys(initialData).every((key) => Array.isArray(merged[key])) ? merged : null
}

// The demo keeps passwords as plain text, which the server never does
const passwords = { store: (text) => text, matches: (text, stored) => text === stored }
const discardFile = (id) => { deleteFile(id).catch(() => {}) }

const ACTIONS = [
  'markNotificationsRead', 'applyToCompany', 'withdrawApplication', 'markUnderReview', 'assignSupervisor',
  'assignToCompany', 'rejectApplication', 'startInternship', 'completeInternship', 'cancelPlacement',
  'saveReview', 'saveEvaluation', 'saveCompany', 'removeCompany', 'createStudentAccount', 'createStaffAccount',
  'updateAccount', 'updateOwnDetails', 'removeAccount', 'changePassword', 'cancelResumeUpdate', 'reviewResume', 'updateStudentProfile',
]

// Runs UIMS without a server: records and files stay in this browser, and anyone can be any demo person
export default function DemoProvider({ Context, children }) {
  // State updates never modify initialData, so it can be used directly
  const [data, setData] = useState(() => usable(loadData()) || initialData)
  const [currentUserId, setCurrentUserId] = useState(loadUserId)
  // After logging out, the next person to log in should not land on the previous person's page
  const [loggedOut, setLoggedOut] = useState(false)

  // Actions always use the newest records: a pop-up can stay open while another tab changes the data
  const newest = useRef()
  newest.current = { data, userId: currentUserId }

  const replaceData = useCallback((next) => {
    newest.current.data = next
    setData(next)
  }, [])

  // Save every change. Untouched demo data isn't saved, so edits to mockData.js still show up.
  useEffect(() => { if (data !== initialData) saveData(data) }, [data])

  // Follow changes made in other tabs
  useEffect(() => onDataChange((saved) => replaceData(usable(saved) || initialData)), [replaceData])

  const run = useCallback((name, args) => {
    const { data: before, userId } = newest.current
    const { data: after, result } = runAction(before, { userId, today: TODAY, passwords, discardFile }, name, args)
    if (after !== before) replaceData(after)
    return result
  }, [replaceData])

  const signIn = useCallback((user) => {
    setCurrentUserId(user?.user_id || null)
    saveUserId(user?.user_id)
  }, [])

  const account = useMemo(() => {
    const find = (test) => newest.current.data.users.find(test)
    return {
      // The same rule as the server: matrix number, staff number, or an administrator's username
      login: (id, password) => {
        const user = findSignInUser(newest.current.data, id)
        if (!user || !passwords.matches(password, user.password)) return { ok: false, error: 'Wrong matrix/staff number or password.' }
        signIn(user)
        return { ok: true, user }
      },
      loginAs: (username) => {
        const user = find((u) => u.username === username)
        if (user) signIn(user)
        return user
      },
      logout: () => { setLoggedOut(true); signIn(null) },
      register: (form) => {
        const result = run('register', [form])
        if (result.ok) signIn(result.user)
        return result
      },
      resetDemo: () => {
        clearData()
        clearFiles().catch(() => {})
        replaceData(initialData)
      },
    }
  }, [run, signIn, replaceData])

  const actions = useMemo(() => ({
    ...Object.fromEntries(ACTIONS.map((name) => [name, (...args) => run(name, args)])),
    // The file goes to browser storage first; the record keeps its id
    submitResume: async (studentId, file) => {
      const file_id = uid('file')
      try {
        await saveFile(file_id, new Blob([file], { type: 'application/pdf' }))
      } catch {
        return { ok: false, error: 'Your browser could not save the file. Free up some space and try again.' }
      }
      return run('submitResume', [studentId, { file_id, file_name: file.name, size: file.size }])
    },
  }), [run])

  const view = useAppView(data, currentUserId)

  // Demo accounts as they are now: an admin may have renamed or removed one
  const { loginAs, resetDemo, ...auth } = account
  const demo = {
    users: demoAccounts.map((a) => ({ ...a, ...data.users.find((u) => u.user_id === a.user_id) })).filter((a) => a.username),
    loginAs,
    switchTo: (acc) => {
      const user = loginAs(acc.username)
      return user ? { ok: true, user } : { ok: false, error: 'This demo account no longer exists.' }
    },
    reset: resetDemo,
  }

  const value = { ...view, ...auth, loggedOut, actions, demo, today: TODAY, stats: publicStats(data) }
  return <Context.Provider value={value}>{children}</Context.Provider>
}
