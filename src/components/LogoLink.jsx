import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { Logo } from './ui'

// Clickable logo: the account's dashboard when signed in, otherwise the landing page.
export default function LogoLink({ onClick, ...logoProps }) {
  const { currentUser } = useApp()

  const handleClick = () => {
    // Already on the target page? Then at least return to the top of it.
    window.scrollTo(0, 0)
    onClick?.()
  }

  return (
    <Link
      to={currentUser ? '/app' : '/'}
      onClick={handleClick}
      className="inline-flex rounded-lg"
      aria-label={currentUser ? 'UIMS, go to dashboard' : 'UIMS, go to home page'}
    >
      <Logo {...logoProps} />
    </Link>
  )
}
