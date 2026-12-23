import { useEffect } from 'react'

const SITE = 'UIMS — USAS Internship Management System'

// Names the browser tab after the page
export function usePageTitle(title) {
  useEffect(() => { document.title = title ? `${title} · UIMS` : SITE }, [title])
}
