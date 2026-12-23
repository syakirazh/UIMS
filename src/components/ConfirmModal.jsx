import { Modal } from './Modal'
import BusyButton from './BusyButton'

// Asks before an action runs. `confirm` is { title, message, label, danger, run } or null.
export default function ConfirmModal({ confirm, onClose }) {
  const accept = async () => { await confirm.run(); onClose() }

  return (
    <Modal
      open={!!confirm}
      onClose={onClose}
      title={confirm?.title}
      size="sm"
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-secondary" autoFocus>Cancel</button>
          <BusyButton onClick={accept} className={confirm?.danger ? 'btn-danger' : 'btn-cta'}>{confirm?.label}</BusyButton>
        </>
      }
    >
      <p className="text-sm text-slate-600">{confirm?.message}</p>
    </Modal>
  )
}
