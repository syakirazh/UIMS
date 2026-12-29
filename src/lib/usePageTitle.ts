import { useEffect } from 'react'

const SITE = 'USAS Internship'

export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} - ${SITE}` : SITE
  }, [title])
}
