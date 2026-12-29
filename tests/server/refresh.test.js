// @vitest-environment node
// Open pages ask for the records once a minute. When nothing changed, the server says only that.
import { expect, it } from 'vitest'
import { startServer } from './start.js'

const server = startServer()
const ask = (browser, tag) => browser.request(`/state?known=${tag}`)

it('answers in a few words when nothing has changed', async () => {
  const farah = await server.signedIn('farah')
  const { tag, data } = await farah.state()
  expect(data.students.length).toBeGreaterThan(0)
  expect(JSON.parse((await ask(farah, tag)).text)).toEqual({ unchanged: true })
  expect((await ask(farah, 'something-else')).data).toEqual(data)
})

it('sends everything again after any change, also one made outside the website', async () => {
  const [farah, admin] = [await server.signedIn('farah'), await server.signedIn('admin')]
  const { tag } = await farah.state()
  expect((await admin.run('removeCompany', 'c8')).ok).toBe(true)
  const next = await ask(farah, tag)
  expect(next.data.companies).toHaveLength(7)
  expect(next.tag).not.toBe(tag)
  await server.db.query("update companies set company_name = 'New Name' where company_id = 'c1'")
  expect((await ask(farah, next.tag)).data.companies[0].company_name).toBe('New Name')
})

it('a refused change leaves everything as it was', async () => {
  const farah = await server.signedIn('farah')
  const { tag } = await farah.state()
  expect((await farah.run('startInternship', 'int1')).ok).toBe(false)
  expect((await ask(farah, tag)).unchanged).toBe(true)
})

it('never takes one person\'s records for another\'s, or for a visitor\'s', async () => {
  const browser = await server.signedIn('farah')
  const { tag } = await browser.state()
  await browser.login('aisyah')
  expect((await ask(browser, tag)).userId).toBe('u1')
  await browser.request('/logout', { method: 'POST' })
  expect(await ask(browser, tag)).toMatchObject({ userId: null, data: null })
})
