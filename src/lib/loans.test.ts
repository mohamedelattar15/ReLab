import { describe, expect, it } from 'vitest'
import { quote, demoState, transition, type Command, type Role } from './loans'

const today = '2026-12-12'
const tomorrow = '2026-12-13'

describe('cycle de prêt', () => {
  it('facture la date de départ et exclut la date de retour', () => {
    expect(quote(today, tomorrow, 20)).toBe(20)
    expect(() => quote(today, today, 20)).toThrow()
    expect(() => quote('2026-02-30', '2026-03-02', 20)).toThrow()
    expect(quote('2027-03-27', '2027-03-30', 20)).toBe(60)
  })

  it('laisse les demandes en attente libres et confirme un seul chevauchement', () => {
    const state = demoState()
    const request = { type: 'request', equipmentId: 'arduino-uno', start: today, end: tomorrow } as const
    transition(state, 'borrower', request, today, 'a')
    transition(state, 'borrower', request, today, 'b')
    expect(state.loans.map(({ status }) => status)).toEqual(['pending', 'pending'])
    expect(() => transition(state, 'borrower', { type: 'accept', loanId: 'a' }, today)).toThrow()
    transition(state, 'owner', { type: 'accept', loanId: 'a' }, today)
    expect(() => transition(state, 'owner', { type: 'accept', loanId: 'b' }, today)).toThrow()
    transition(state, 'borrower', { ...request, start: tomorrow, end: '2026-12-14' }, today, 'c')
    transition(state, 'owner', { type: 'accept', loanId: 'c' }, today)
    expect(state.loans.map(({ status }) => status)).toEqual(['confirmed', 'pending', 'confirmed'])
  })

  it('exige un contrôle de retour et une validation après réparation', () => {
    const state = demoState()
    const apply = (role: Role, command: Command) => transition(state, role, command, today, 'a')
    apply('borrower', { type: 'request', equipmentId: 'arduino-uno', start: today, end: tomorrow })
    apply('owner', { type: 'accept', loanId: 'a' })
    apply('owner', { type: 'handover', loanId: 'a', note: 'Câble présent' })
    apply('owner', { type: 'report', loanId: 'a', note: 'Câble manquant' })
    expect(state.loans[0]).toMatchObject({ status: 'active', anomaly: 'Câble manquant' })
    apply('owner', { type: 'return', loanId: 'a', note: 'Câble requis', defective: true })
    expect(state.loans[0]).toMatchObject({ status: 'returned', returnedOn: today })
    expect(() => apply('borrower', { type: 'request', equipmentId: 'arduino-uno', start: today, end: tomorrow })).toThrow()
    apply('owner', { type: 'repair', equipmentId: 'arduino-uno' })
    expect(() => apply('owner', { type: 'approve', equipmentId: 'arduino-uno' })).toThrow()
    apply('admin', { type: 'rejectRepair', equipmentId: 'arduino-uno' })
    apply('owner', { type: 'repair', equipmentId: 'arduino-uno' })
    apply('admin', { type: 'approve', equipmentId: 'arduino-uno' })
    expect(state.conditions['arduino-uno']).toBe('usable')
  })

  it('bloque une remise tant que le prêt précédent reste en cours', () => {
    const state = demoState()
    transition(state, 'borrower', { type: 'request', equipmentId: 'arduino-uno', start: today, end: tomorrow }, today, 'a')
    transition(state, 'borrower', { type: 'request', equipmentId: 'arduino-uno', start: tomorrow, end: '2026-12-14' }, today, 'b')
    transition(state, 'owner', { type: 'accept', loanId: 'a' }, today)
    transition(state, 'owner', { type: 'accept', loanId: 'b' }, today)
    transition(state, 'owner', { type: 'handover', loanId: 'a', note: 'Complet' }, today)
    expect(() => transition(state, 'owner', { type: 'handover', loanId: 'b', note: 'Complet' }, tomorrow)).toThrow()
    expect(state.loans[1].status).toBe('confirmed')
    transition(state, 'owner', { type: 'cancel', loanId: 'b' }, tomorrow)
    expect(state.loans[1].status).toBe('cancelled')
  })

  it('accepte un prêt gratuit et refuse un tarif invalide', () => {
    expect(quote(today, tomorrow, 0)).toBe(0)
    expect(() => quote(today, tomorrow, -1)).toThrow('tarif')
    expect(() => quote(today, tomorrow, Number.POSITIVE_INFINITY)).toThrow('tarif')
  })

  it('laisse la demande en attente si un prêt non restitué est en retard', () => {
    const state = demoState()
    transition(state, 'borrower', { type: 'request', equipmentId: 'arduino-uno', start: today, end: tomorrow }, today, 'a')
    transition(state, 'owner', { type: 'accept', loanId: 'a' }, today)
    transition(state, 'owner', { type: 'handover', loanId: 'a', note: 'Complet' }, today)
    transition(state, 'borrower', {
      type: 'request', equipmentId: 'arduino-uno', start: '2026-12-15', end: '2026-12-16',
    }, today, 'b')

    expect(() => transition(state, 'owner', { type: 'accept', loanId: 'b' }, '2026-12-14')).toThrow('retard')
    expect(state.loans[1].status).toBe('pending')
  })
})
