import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import ConfirmModal from '@/components/ui/ConfirmModal'
import { useToast } from '@/components/ui/Toast'

// Clears everything saved in this browser and returns to the original demo data
export default function ResetDemoButton({ className }) {
  const { demo } = useApp()
  const toast = useToast()
  const [confirm, setConfirm] = useState(null)

  const ask = () => setConfirm({
    title: 'Reset demo data?',
    message: 'Every account, application, resume and other change made in this browser will be deleted. The original demo data comes back. This can\'t be undone.',
    label: 'Reset data',
    danger: true,
    run: () => { demo.reset(); toast('Demo data reset.', 'info') },
  })

  return (
    <>
      <button type="button" onClick={ask} className={className}><RotateCcw size={14} /> Reset demo data</button>
      <ConfirmModal confirm={confirm} onClose={() => setConfirm(null)} />
    </>
  )
}
