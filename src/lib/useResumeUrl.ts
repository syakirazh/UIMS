import { useEffect, useState } from 'react'
import { resumeUrl } from './api'
import { USE_SERVER } from './runtimeMode'
import { loadFile } from './storage'

// One link per file, kept for the life of the page so opened tabs keep working
const urls = new Map()

// Returns { url, missing } for a resume. The seeded sample is a normal link, and so are files on
// the server. In the demo, uploaded files are read from browser storage first.
export function useResumeUrl(resume) {
  const id = USE_SERVER ? null : resume?.file_id
  const [state, setState] = useState({ id: null, url: null })

  useEffect(() => {
    if (!id) return undefined
    let active = true
    const load = async () => {
      if (!urls.has(id)) {
        const blob = await loadFile(id).catch(() => null)
        if (blob && !urls.has(id)) urls.set(id, URL.createObjectURL(blob as Blob))
      }
      if (active) setState({ id, url: urls.get(id) || null })
    }
    load()
    return () => { active = false }
  }, [id])

  if (USE_SERVER && resume?.file_id) return { url: resumeUrl(resume.file_id), missing: false }
  if (!id) return { url: resume?.url || null, missing: false }
  const loaded = state.id === id
  return { url: loaded ? state.url : null, missing: loaded && !state.url }
}
