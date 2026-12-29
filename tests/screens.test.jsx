// The real pages, used the way a person would: open, click, type, read
import { StrictMode } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { ToastProvider } from '../src/components/Toast'
import { AppProvider } from '../src/context/AppContext'
import { initialData } from '../src/data/mockData'
import { loadData } from '../src/lib/storage'

const user = userEvent.setup()

// Opens an address, already signed in when a username is given
function open(path, username) {
  const account = initialData.users.find((u) => u.username === username)
  if (account) sessionStorage.setItem('uims.userId', account.user_id)
  window.history.replaceState(null, '', path)
  render(
    <StrictMode>
      <BrowserRouter><AppProvider><ToastProvider><App /></ToastProvider></AppProvider></BrowserRouter>
    </StrictMode>,
  )
}

const main = () => within(screen.getByRole('main'))
const dialog = () => within(screen.getByRole('dialog'))
const click = (name, area = screen) => user.click(area.getByRole('button', { name }))
const cardOf = (name) => within(main().getByText(name).closest('.card'))
const retype = async (label, text) => {
  await user.clear(screen.getByLabelText(label))
  await user.type(screen.getByLabelText(label), text)
}

// Any warning React prints is treated as a failure
let errors
beforeEach(() => { errors = vi.spyOn(console, 'error').mockImplementation(() => {}) })
afterEach(() => {
  const messages = errors.mock.calls.map((args) => args.join(' '))
  errors.mockRestore()
  expect(messages).toEqual([])
})

describe('every page opens', () => {
  it.each([
    ['nobody', '/', /Find the internship/],
    ['nobody', '/login', 'Welcome back'],
    ['nobody', '/register', 'Create your student account'],
    ['aisyah', '/app', 'Welcome back, Aisyah'],
    ['aisyah', '/app/browse', 'Find internships'],
    ['aisyah', '/app/company/c1', 'TechNova Solutions Sdn Bhd'],
    ['aisyah', '/app/applications', 'My applications'],
    ['aisyah', '/app/internship', 'My internship'],
    ['aisyah', '/app/profile', 'My profile'],
    ['rahman', '/app', 'Welcome, Dr. Rahman'],
    ['rahman', '/app/applications', 'Applications'],
    ['rahman', '/app/students', 'My students'],
    ['rahman', '/app/profile', 'My profile'],
    ['admin', '/app', 'Admin dashboard'],
    ['admin', '/app/companies', 'Companies'],
    ['admin', '/app/companies/c1', 'TechNova Solutions Sdn Bhd'],
    ['admin', '/app/internships', 'Internships'],
    ['admin', '/app/resumes', 'Resumes'],
    ['admin', '/app/users', 'Users'],
    ['admin', '/app/profile', 'My profile'],
  ])('%s at %s', (username, path, heading) => {
    open(path, username)
    expect(window.location.pathname).toBe(path)
    expect(screen.getAllByRole('heading', { name: heading }).length).toBeGreaterThan(0)
  })
})

describe('who can open what', () => {
  it.each([
    ['nobody', '/app/users', '/login'],
    ['nobody', '/nonsense', '/'],
    ['aisyah', '/app/users', '/app'],
    ['aisyah', '/app/students', '/app'],
    ['rahman', '/app/companies', '/app'],
    ['rahman', '/app/browse', '/app'],
    ['admin', '/app/applications', '/app'],
    ['admin', '/login', '/app'],
    ['hafiz', '/app/users', '/app/profile'], // no resume yet, so the profile comes first
  ])('%s asking for %s lands on %s', async (username, path, landing) => {
    open(path, username)
    await waitFor(() => expect(window.location.pathname).toBe(landing))
  })
})

describe('signing in and registering', () => {
  it('returns to the page that was asked for', async () => {
    open('/app/internships')
    await retype(/^Matrix or staff number/, 'admin')
    await retype(/^Password/, 'wrong')
    await click('Sign in')
    expect(await screen.findByText('Wrong matrix/staff number or password.')).toBeTruthy()
    await retype(/^Password/, 'uims2026')
    await click('Sign in')
    await waitFor(() => expect(document.title).toBe('Internships · UIMS'))
  })

  it('accepts only USAS students', async () => {
    open('/register')
    await retype(/^Full name/, 'Ali Bin Abu')
    expect(screen.queryByLabelText(/^Username/)).toBeNull()
    await retype(/^Password/, 'intern-2030')
    await retype(/^Email/, 'ali@gmail.com')
    await retype(/^Matrix number/, 'abc')
    await click('Create account')
    expect(screen.getByText(/ending in @student\.usas\.edu\.my/)).toBeTruthy()
    expect(screen.getByText(/I or D and 8 digits/)).toBeTruthy()

    await retype(/^Email/, 'ali@student.usas.edu.my')
    await retype(/^Matrix number/, 'i26200009')
    await retype(/^Confirm password/, 'intern-2003')
    await click('Create account')
    expect(screen.getByText('The two passwords don\'t match')).toBeTruthy()
    expect(window.location.pathname).toBe('/register')

    await retype(/^Confirm password/, 'intern-2030')
    await click('Create account')
    await waitFor(() => expect(window.location.pathname).toBe('/app/profile'))
  })
})

describe('students', () => {
  it('see how far their internship has come', () => {
    open('/app', 'aisyah') // 1 March to 31 August 2026, and it is 3 June
    expect(main().getByText('Progress').parentElement.textContent).toBe('Progress51%')
    expect(main().getByText('Progress').parentElement.nextElementSibling.firstElementChild.style.width).toBe('51%')
  })

  it('apply to a company', async () => {
    open('/app/company/c1', 'nurul')
    await click('Apply now')
    await retype(/^Motivation/, 'Too short')
    await click('Submit application', dialog())
    expect(dialog().getByText(/at least 20 characters/)).toBeTruthy()
    await retype(/^Motivation/, 'I would like to learn from your team.')
    await click('Submit application', dialog())
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(loadData().applications.at(-1)).toMatchObject({ student_id: 'st4', company_id: 'c1', status: 'applied' })
  })

  it('go back to the company list from a page opened by link', async () => {
    open('/app/company/c1', 'nurul')
    await click('Back')
    await waitFor(() => expect(window.location.pathname).toBe('/app/browse'))
  })

  it('don\'t see who wrote a review', () => {
    open('/app/company/c5', 'nurul')
    expect(main().getByText(/Great design culture/)).toBeTruthy()
    expect(main().getByText(/Former intern/)).toBeTruthy()
    expect(document.body.textContent).not.toMatch(/Mei Ling/)
  })

  it('correct their review', async () => {
    open('/app/internship', 'meiling')
    await click('Edit review')
    const text = dialog().getByRole('textbox')
    expect(text.value).toMatch(/Great design culture/)
    await user.clear(text)
    await user.type(text, 'A corrected review.')
    await click('Save changes', dialog())
    expect(main().getByText(/A corrected review/)).toBeTruthy()
    expect(main().getByText(/Edited 03 Jun 2026/)).toBeTruthy()
  })

  it('upload a resume, which the admin approves', async () => {
    open('/app/profile', 'hafiz')
    await user.upload(screen.getByLabelText('Resume file'), new File(['%PDF-1.4'], 'hafiz.pdf', { type: 'application/pdf' }))
    await user.click(await screen.findByRole('button', { name: 'Submit for review' }))
    expect(await main().findByText('Waiting for review')).toBeTruthy()

    await click('Log out')
    await user.click(await screen.findByRole('button', { name: /System Administrator/ }))
    await user.click(await screen.findByRole('link', { name: /^Resumes/ }))
    await user.click(await screen.findByRole('button', { name: 'Review' }))
    await click('Approve', dialog())
    expect(loadData().students.find((s) => s.student_id === 'st8').resume.status).toBe('approved')
  })
})

describe('supervisors', () => {
  it('with nobody to supervise see 0, not a missing value', () => {
    open('/app/profile', 'siti')
    expect(main().getByText('Students supervised').parentElement.textContent).toBe('Students supervised0')
  })

  it('see a student\'s details and place them', async () => {
    open('/app/applications', 'rahman')
    await click('Profile', cardOf('Arjun Subramaniam'))
    expect(dialog().getByText('014-9988776')).toBeTruthy()
    expect(dialog().getByText('TensorFlow')).toBeTruthy()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()

    await click('Assign to company', cardOf('Arjun Subramaniam'))
    await click('Confirm placement', dialog())
    expect(main().queryByText('Arjun Subramaniam')).toBeNull()
    expect(loadData().internships.at(-1)).toMatchObject({ student_id: 'st3', company_id: 'c4' })
  })

  it('evaluate an intern', async () => {
    open('/app/students', 'farah')
    await click('Evaluate', cardOf('Aisyah Binti Karim'))
    const [performance, professional] = dialog().getAllByLabelText('4 stars')
    await user.click(performance)
    await user.click(professional)
    await user.type(dialog().getByRole('textbox'), 'Works well with the team.')
    await click('Save evaluation', dialog())
    expect(cardOf('Aisyah Binti Karim').getByText(/Works well with the team/)).toBeTruthy()
  })
})

describe('the admin', () => {
  it('changes their own details', async () => {
    open('/app/profile', 'admin')
    await click(/Edit details/)
    await retype(/^Username/, 'aisyah')
    await click(/Save details/)
    expect(await main().findByText('That username is already taken.')).toBeTruthy()
    await retype(/^Username/, 'boss')
    await retype(/^Full name/, 'Puan Boss')
    await click(/Save details/)
    expect(await main().findByRole('heading', { name: 'Puan Boss' })).toBeTruthy()
    expect(main().getByText('@boss')).toBeTruthy()
    expect(main().queryByRole('button', { name: /Save details/ })).toBeNull()
  })

  it('reads an evaluation and review without being able to change them', async () => {
    open('/app/internships', 'admin')
    await click('Read feedback for Tan Mei Ling')
    expect(dialog().getByText('Evaluation by Ms. Farah Aziz')).toBeTruthy()
    expect(dialog().getByText(/Great design culture/)).toBeTruthy()
    expect(dialog().queryByRole('button', { name: /Edit/ })).toBeNull()
  })

  it('searches the companies', async () => {
    open('/app/companies', 'admin')
    await user.type(main().getByLabelText('Search companies'), 'fintech')
    expect(main().getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Maybank Digital', 'Ata Plus'])
  })
})

describe('menus and pop-ups', () => {
  it('ask before typed work is lost', async () => {
    open('/app/company/c1', 'nurul')
    await click('Apply now')
    await retype(/^Motivation/, 'Half a sentence')
    await user.keyboard('{Escape}')
    expect(dialog().getByText(/Close without saving/)).toBeTruthy()
    await click('Discard', dialog())
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('close with Escape', async () => {
    open('/app', 'admin')
    const menu = screen.getByRole('button', { name: 'Account menu' })
    await user.click(menu)
    expect(menu.getAttribute('aria-expanded')).toBe('true')
    await user.keyboard('{Escape}')
    expect(menu.getAttribute('aria-expanded')).toBe('false')
  })
})
