// @vitest-environment node
// "Switch role" on the website: only between accounts marked as demo accounts
import { describe, expect, it } from 'vitest'
import { startServer } from './start.js'

const server = startServer()
const markDemo = (...names) => server.db.query('update users set is_demo = true where username = any($1::text[])', [names])
const idOfUser = async (name) => (await server.db.query('select user_id from users where username = $1', [name]))[0].user_id
const switchTo = async (browser, name) => (await browser.request('/demo-switch', { body: { userId: await idOfUser(name) } })).result

describe('demo accounts', () => {
  it('switch to another demo account without a password', async () => {
    await markDemo('admin', 'rahman', 'hafiz')
    const browser = await server.signedIn('rahman')
    const { accounts } = await browser.request('/demo-accounts')
    expect(accounts.map((a) => a.name).sort()).toEqual(['Dr. Rahman Hashim', 'Hafiz Bin Omar', 'System Administrator'])
    expect(accounts.find((a) => a.name === 'Hafiz Bin Omar').note).toBe('Student · I23200041')
    expect(await switchTo(browser, 'hafiz')).toEqual({ ok: true })
    expect((await browser.state()).userId).toBe(await idOfUser('hafiz'))
  })

  it('are not offered to a real account, which cannot switch', async () => {
    await markDemo('rahman', 'hafiz')
    const real = await server.signedIn('farah')
    expect((await real.request('/demo-accounts')).accounts).toEqual([])
    expect(await switchTo(real, 'hafiz')).toEqual(expect.objectContaining({ ok: false }))
    expect((await real.state()).userId).toBe(await idOfUser('farah'))
  })

  it('cannot switch to a real account', async () => {
    await markDemo('rahman', 'hafiz')
    const demo = await server.signedIn('rahman')
    expect(await switchTo(demo, 'farah')).toEqual(expect.objectContaining({ ok: false }))
    expect(await switchTo(demo, 'admin')).toEqual(expect.objectContaining({ ok: false }))
    expect((await demo.state()).userId).toBe(await idOfUser('rahman'))
  })

  it('need someone signed in', async () => {
    await markDemo('rahman', 'hafiz')
    const visitor = server.browser()
    expect((await visitor.request('/demo-accounts')).accounts).toEqual([])
    expect(await switchTo(visitor, 'hafiz')).toEqual(expect.objectContaining({ ok: false }))
    expect((await visitor.state()).userId).toBe(null)
  })
})
