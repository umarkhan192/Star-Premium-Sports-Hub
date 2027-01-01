import { createRoot } from 'react-dom/client'
import Hub from '../app/hub'
import {
  act,
  empty,
  uid,
  price,
  hours,
  timeNow,
  project,
  midnight,
  today,
  roles,
  type Role,
  type Call,
} from '../lib/model'

const storage = 'star-demo-v3'
const sampleMember = {
  name: 'Demo Falcons',
  id: 'SP-000000000001',
  phone: '03000000000',
}
let signedIn = false
function samples() {
  const data = empty()
  const nextDay = midnight(today()) + 24
  data.games.push({
    id: 'practice',
    kind: 'Tournament',
    title: 'Sample · Weekend Cricket Cup',
    start: nextDay + 18,
    duration: 3,
    detail:
      'Sample event for this demo. Visit Staff login → Owner → Events to schedule your own.',
    block: true,
  })
  const now = timeNow(),
    base = nextDay - 24
  function add(
    name: string,
    start: number,
    duration: number,
    a = 0,
    qty = 1,
    guest = false,
  ) {
    const total = hours(start, duration).reduce(
      (s, t) => s + qty * price(a, t, data.settings),
      0,
    )
    const b = act(
      data,
      {
        action: 'book',
        key: uid(),
        name,
        phone: '03000000000',
        start,
        duration,
        a,
        qty,
        total,
        method: 'Cash in hand',
      },
      guest ? 'guest' : 'cashier',
      Math.min(start - 1, now),
      name === sampleMember.name ? sampleMember : undefined,
    )!
    if (!guest) {
      const at = Math.min(start + 0.1, now)
      act(
        data,
        {
          action: 'payment',
          id: b.id,
          tx: uid(),
          amount: total,
          method: b.method,
          reference: '',
        },
        'cashier',
        at,
      )
      if (start + duration <= now)
        act(data, { action: 'complete', id: b.id }, 'cashier', start + duration)
    }
  }
  ;[2, 3, 1, 4, 3, 1, 2, 4, 3, 2, 4, 1, 3].forEach((n, i) => {
    const t = base - 24 * (i + 1)
    add('Demo Falcons', t + 8, n)
    add('Demo Stars', t + 19, 1 + (i % 3))
    add('Demo Family', t + 15, 1, 1, n)
  })
  add('Demo XI', base + 7, 2)
  add('Demo Family', base + 13, 1, 2, 4)
  add('Demo Strikers', base + 20, 2)
  add('Demo Tigers', nextDay + 16, 1, 0, 1, true)
  add('Demo Lions', nextDay + 22, 2, 0, 1, true)
  act(
    data,
    {
      action: 'book',
      start: nextDay + 11,
      name: sampleMember.name,
      phone: sampleMember.phone,
      duration: 1,
      total: price(0, nextDay + 11, data.settings),
      qty: 1,
      a: 0,
      key: uid(),
      method: 'Cash in hand',
    },
    'cashier',
    now,
    sampleMember,
  )
  return data
}
let data = samples(),
  role: Role = 'guest'
const demoCall: Call = async (f) => {
  try {
    const raw = localStorage.getItem(storage)
    if (raw) data = JSON.parse(raw)
    else localStorage.setItem(storage, JSON.stringify(data))
  } catch {}
  if (f.action === 'demoMember') {
    role = 'guest'
    signedIn = true
    return { view: project(data, role, sampleMember) }
  }
  if (f.action === 'login' || f.action === 'logout') {
    signedIn = false
    role =
      f.action === 'login' && roles.some((x) => x === f.role)
        ? (f.role as Role)
        : 'guest'
    return { view: project(data, role) }
  }
  if (
    f.memberCode &&
    (f.memberCode !== sampleMember.id || f.phone !== sampleMember.phone)
  )
    throw Error('Use the demo member ID and number.')
  const slip = act(
    data,
    f,
    role,
    undefined,
    signedIn || f.memberCode ? sampleMember : undefined,
  )
  if (!['view', 'lookup'].includes(String(f.action)))
    try {
      localStorage.setItem(storage, JSON.stringify(data))
    } catch {}
  return {
    view: project(data, role, signedIn ? sampleMember : undefined),
    slip,
  }
}
createRoot(document.getElementById('hub')!).render(<Hub demoCall={demoCall} />)
