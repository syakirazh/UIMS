import { createContext, useContext } from 'react'
import DemoProvider from './DemoProvider'
import ServerProvider from './ServerProvider'
import { USE_SERVER } from '../lib/runtimeMode'

const AppContext = createContext(null)

// Two ways to run the same pages: with the server (the published website), or as a demo that
// keeps everything in the browser. Both give the pages the same things.
const Provider = USE_SERVER ? ServerProvider : DemoProvider

export function AppProvider({ children }) {
  return <Provider Context={AppContext}>{children}</Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within <AppProvider>')
  return ctx
}
