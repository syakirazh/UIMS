import { Modal } from '@/components/ui/Modal'
import BusyButton from '@/components/ui/BusyButton'

// Asks before an action runs. `confirm` is { title, message, label, danger, run } or null.
export default function ConfirmModal({ confirm, onClose }) {
  const accept = async () => {
    const run = confirm?.run
    onClose?.()
    if (run) await run()
  }

  return (
    <Modal
      open={!!confirm}
      onClose={onClose}
      title={confirm?.title}
      size="sm"
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-secondary btn-sm h-8 px-3 text-xs" autoFocus>Cancel</button>
          <BusyButton onClick={accept} className={confirm?.danger ? 'btn-danger btn-sm h-8 px-3 text-xs' : 'btn-cta btn-sm h-8 px-3 text-xs'}>{confirm?.label}</BusyButton>
        </>
      }
    >
      <p className="text-sm text-slate-600">{confirm?.message}</p>
    </Modal>
  )
}
