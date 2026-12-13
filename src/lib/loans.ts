export type Role = 'borrower' | 'owner' | 'admin'

export type Command =
  | { type: 'request'; equipmentId: string; start: string; end: string }
  | { type: 'accept'; loanId: string }
  | { type: 'handover'; loanId: string; note: string }
  | { type: 'report'; loanId: string; note: string }
  | { type: 'return'; loanId: string; note: string; defective: boolean }
  | { type: 'cancel'; loanId: string; note?: string }
  | { type: 'repair' | 'approve' | 'rejectRepair'; equipmentId: string }

type Condition = 'usable' | 'defective' | 'awaitingApproval'
type LoanStatus = 'pending' | 'confirmed' | 'active' | 'returned' | 'cancelled'

interface Loan {
  id: string
  equipmentId: string
  start: string
  end: string
  total: number
  status: LoanStatus
  handoverNote?: string
  anomaly?: string
  returnNote?: string
  returnedOn?: string
  cancellationReason?: string
}

interface LoanState {
  dailyRates: Record<string, number>
  conditions: Record<string, Condition>
  loans: Loan[]
}

const roles: Record<Command['type'], Role> = {
  request: 'borrower',
  accept: 'owner',
  handover: 'owner',
  report: 'owner',
  return: 'owner',
  cancel: 'owner',
  repair: 'owner',
  approve: 'admin',
  rejectRepair: 'admin',
}

function civilDay(value: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error('Date civile invalide.')
  }

  // UTC sert uniquement à compter les jours civils sans variation liée au fuseau.
  const date = new Date(`${value}T00:00:00Z`)
  const timestamp = date.getTime()
  if (!Number.isFinite(timestamp) || date.toISOString().slice(0, 10) !== value) {
    throw new Error('Date civile invalide.')
  }
  return timestamp / 86_400_000
}

export function quote(start: string, end: string, dailyRate: number): number {
  const days = civilDay(end) - civilDay(start)
  if (days <= 0) throw new Error('Le retour doit être postérieur au départ.')

  const total = days * dailyRate
  if (dailyRate < 0 || !Number.isFinite(total)) {
    throw new Error('Le tarif journalier est invalide.')
  }
  return total
}

export function demoState(): LoanState {
  return {
    dailyRates: { 'arduino-uno': 20 },
    conditions: { 'arduino-uno': 'usable' },
    loans: [],
  }
}

function checkAvailability(state: LoanState, equipmentId: string, start: string, end: string) {
  if (state.conditions[equipmentId] !== 'usable') {
    throw new Error('Le matériel est indisponible.')
  }
  const occupied = state.loans.some(
    (loan) => loan.equipmentId === equipmentId
      && (loan.status === 'confirmed' || loan.status === 'active')
      && loan.start < end && start < loan.end,
  )
  if (occupied) throw new Error('Le créneau chevauche une réservation confirmée.')
}

function controlNote(note: string): string {
  const value = note.trim()
  if (!value) throw new Error('Une observation de contrôle est requise.')
  return value
}

export function transition(
  state: LoanState,
  role: Role,
  command: Command,
  today: string,
  requestId?: string,
): void {
  if (role !== roles[command.type]) throw new Error('Action non autorisée.')
  civilDay(today)

  if ('equipmentId' in command) {
    const { equipmentId } = command
    if (!Object.hasOwn(state.conditions, equipmentId)) throw new Error('Matériel inconnu.')
    const condition = state.conditions[equipmentId]

    switch (command.type) {
      case 'request': {
        if (!requestId?.trim() || state.loans.some((loan) => loan.id === requestId)) {
          throw new Error('Identifiant de demande manquant ou déjà utilisé.')
        }
        const { start, end } = command
        const total = quote(start, end, state.dailyRates[equipmentId])
        checkAvailability(state, equipmentId, start, end)
        state.loans.push({ id: requestId, equipmentId, start, end, total, status: 'pending' })
        return
      }
      case 'repair':
        if (condition !== 'defective') throw new Error('Seul un matériel défectueux peut être réparé.')
        state.conditions[equipmentId] = 'awaitingApproval'
        return
      case 'approve':
      case 'rejectRepair':
        if (condition !== 'awaitingApproval') throw new Error('Aucune réparation à valider.')
        state.conditions[equipmentId] = command.type === 'approve' ? 'usable' : 'defective'
        return
    }
  }

  const loan = state.loans.find(({ id }) => id === command.loanId)
  if (!loan) throw new Error('Prêt introuvable.')
  const { equipmentId } = loan
  const activeLoan = state.loans.find(
    (other) => other.equipmentId === equipmentId && other.status === 'active',
  )

  switch (command.type) {
    case 'accept':
      if (loan.status !== 'pending') throw new Error('La demande doit être en attente.')
      if (activeLoan && activeLoan.end < today) throw new Error('Un prêt est en retard.')
      checkAvailability(state, equipmentId, loan.start, loan.end)
      loan.status = 'confirmed'
      return
    case 'handover':
      if (loan.status !== 'confirmed') throw new Error('La réservation doit être confirmée.')
      if (activeLoan) throw new Error('Le prêt précédent doit être restitué.')
      if (state.conditions[equipmentId] !== 'usable') throw new Error('Le matériel est indisponible.')
      loan.handoverNote = controlNote(command.note)
      loan.status = 'active'
      return
    case 'report':
      if (loan.status !== 'active') throw new Error('Le prêt doit être en cours.')
      loan.anomaly = controlNote(command.note)
      return
    case 'return':
      if (loan.status !== 'active') throw new Error('Le prêt doit être en cours.')
      loan.returnNote = controlNote(command.note)
      loan.returnedOn = today
      loan.status = 'returned'
      if (command.defective) state.conditions[equipmentId] = 'defective'
      return
    case 'cancel': {
      if (loan.status !== 'confirmed') throw new Error('La réservation doit être confirmée.')
      const reason = command.note?.trim()
      if (reason) {
        loan.cancellationReason = reason
      } else if (state.conditions[equipmentId] !== 'usable') {
        loan.cancellationReason = 'Le matériel est indisponible.'
      } else if (activeLoan && activeLoan.end <= loan.start) {
        loan.cancellationReason = 'Le prêt précédent n’a pas été restitué.'
      } else {
        throw new Error('Un motif d’annulation est requis.')
      }
      loan.status = 'cancelled'
    }
  }
}
