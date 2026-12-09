import { describe, expect, it } from 'vitest'
import { actionsFor, issueFormErrors, maintChatOk, photoError, photoPath, sortIssues, type Issue } from '../web/src/lib/issues'

describe('report form', () => {
  it('checks the same things as the server', () => {
    expect(issueFormErrors({ roomId: 'r', kind: 'ac', note: '' })).toEqual([])
    expect(issueFormErrors({ roomId: '', kind: 'other', note: ' ' })).toEqual(['room-missing', 'note-missing'])
  })
  it('takes a JPG, PNG or WebP photo under 5 MB, saved in the reporter’s own folder', () => {
    expect(photoError({ size: 1000, type: 'image/jpeg' })).toBeNull()
    expect(photoError({ size: 1000, type: 'image/heic' })).toBe('photo-type')
    expect(photoError({ size: 5 * 1024 * 1024, type: 'image/png' })).toBe('photo-big')
    expect(photoPath('u1', 'image/webp', '1b9d6bcd-bbfd-4b2d')).toBe('roomIssues/u1/1b9d6bcd-bbfd-4b2d.webp')
    expect(photoPath('u1', 'image/png', '../../x')).toBe('roomIssues/u1/x.png')
  })
})

describe('Admin list', () => {
  const I = (id: string, state: Issue['state'], at: number) => ({ id, state, at }) as Issue
  it('shows open reports first, newest first', () => {
    expect(sortIssues([I('a', 'fixed', 9), I('b', 'sent', 1), I('c', 'new', 2), I('d', 'new', 5), I('e', 'blocked', 3)]).map((i) => i.id)).toEqual(['d', 'c', 'e', 'b', 'a'])
  })
  it('offers only the next steps', () => {
    expect(actionsFor('new')).toEqual({ send: true, block: true, fix: true })
    expect(actionsFor('sent')).toEqual({ send: false, block: true, fix: true })
    expect(actionsFor('blocked')).toEqual({ send: false, block: false, fix: true })
    expect(actionsFor('fixed')).toEqual({ send: false, block: false, fix: false })
  })
  it('accepts a Telegram chat ID or channel name for the maintenance team', () => {
    expect(['-1001234567890', '123456', '@nis_maint'].map(maintChatOk)).toEqual([true, true, true])
    expect(['', 'https://t.me/x', '@ab', '12a'].map(maintChatOk)).toEqual([false, false, false, false])
  })
})
