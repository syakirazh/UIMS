import { useApp } from '../context/AppContext'
import { Badge } from './ui'

// Marks a demo account or company for real administrators. In a demo account everybody is one, so nothing is marked.
export default function DemoBadge({ of: record }) {
  const { currentUser } = useApp()
  if (!record?.is_demo || currentUser?.is_demo) return null
  return <Badge className="shrink-0 bg-amber-100 text-amber-800">Demo</Badge>
}
