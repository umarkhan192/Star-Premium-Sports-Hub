import {
  act,
  empty,
  midnight,
  today,
  timeNow,
  price,
  uid,
  type Role,
} from '../../lib/model'

export type StaffRole = Exclude<Role, 'guest'>
export const demoMember = {
  id: 'SP-000000000001',
  name: 'Demo Falcons',
  phone: '03000000000',
}
export function practiceDay() {
  const data = empty()
  const tomorrow = midnight(today()) + 24
  const add = (
    ref: string,
    name: string,
    start: number,
    pending = false,
    member = false,
    amount = 0,
    a = 0,
  ) => {
    const total = price(a, start, data.settings)
    const b = act(
      data,
      {
        action: 'book',
        key: uid(),
        name,
        phone: '0300000000' + ((data.bookings.length % 9) + 1),
        a,
        qty: 1,
        start,
        duration: 1,
        total,
        method: 'Cash in hand',
      },
      pending ? 'guest' : 'cashier',
      start - 2,
      member ? demoMember : undefined,
    )!
    b.id = 'DEMO-' + ref
    const stored = data.bookings[0]
    stored.id = b.id
    if (amount)
      act(
        data,
        {
          action: 'payment',
          id: b.id,
          amount,
          tx: uid(),
          method: 'Cash in hand',
          reference: '',
        },
        'cashier',
        Math.min(start, timeNow()),
      )
    return stored
  }
  for (let i = 1; i <= 10; i++) {
    const start = tomorrow - 24 * (i + 1) + 9
    const b = add(
      'VISIT' + i,
      demoMember.name,
      start,
      false,
      true,
      price(0, start, data.settings),
    )
    act(data, { action: 'complete', id: b.id }, 'cashier', start + 1)
  }
  add('MOVE', 'River XI', tomorrow + 8)
  add('CANCEL', 'Tigers', tomorrow + 12)
  add('REFUND', 'City XI', tomorrow + 16, false, false, 500)
  add('POINTS', demoMember.name, tomorrow + 11, false, true)
  add('FINISH', 'Demo Family', Math.floor(timeNow()) - 1, false, false, 150, 1)
  add('PAY', 'Green XI', tomorrow + 13)
  add('REQUEST', 'Star Juniors', tomorrow + 15, true)
  act(
    data,
    {
      action: 'publish',
      kind: 'Tournament',
      title: 'Demo Cup',
      detail: 'Sample event',
      start: tomorrow + 24 + 18,
      duration: 2,
      block: true,
    },
    'admin',
  )
  return data
}

export type Lesson = {
  id: string
  title: string
  en: string
  ur: string
  tab?: 'Overview' | 'Accounts' | 'Events' | 'Settings'
  for?: 'manager' | 'owner'
  ref?: string
  target: string
}
const guide: Lesson[] = [
  {
    id: 'overview',
    title: 'Read the dashboard',
    tab: 'Overview',
    for: 'manager',
    target: '.ownerOverview',
    en: 'Compare collections with completed sales. Change the reporting day, select a revenue bar and open a booking from the ground timeline.',
    ur: 'Collections ko completed sales se milayein. Date badlein, revenue chart ki bar par tap karein aur ground timeline se booking kholein.',
  },
  {
    id: 'week',
    title: 'Check available hours',
    target: '.calendar7',
    en: 'Select Week in the cricket calendar. Look for the Demo Cup block. Select a free future hour to start a counter booking, or a reserved hour to see the customer.',
    ur: 'Cricket calendar par Week dabayein. Demo Cup ka block dekhein. Aagay ka khaali ghanta chun kar booking banayein ya reserved ghante par customer dekhein.',
  },
  {
    id: 'book',
    title: 'Make a counter booking',
    target: '.titleRow .primary',
    en: 'Select New booking. Try cricket or a kids’ activity. Check the time, duration and total, then confirm. On the live site, this opens the main slot picker. For members, match their ID and registered phone.',
    ur: 'New booking dabayein. Activity, waqt, ghante aur total check karke confirm karein. Live site par pehle slot chunein. Member ke liye us ki ID aur registered number milayein.',
  },
  {
    id: 'search',
    title: 'Find a booking',
    target: '.ledger',
    en: 'Type Star Juniors in the search field. Try a phone, booking ID or member ID. Filter by date, sport or status. Open a result to see its payment history. Cashiers refer pending requests to a manager.',
    ur: 'Search mein Star Juniors likhein. Phone, booking ID ya member ID bhi chalta hai. Date, sport ya status se filter karein. Pending request admin ya owner approve karega.',
  },
  {
    id: 'confirm',
    title: 'Approve a request',
    target: '[data-practice="confirm"]',
    for: 'manager',
    ref: 'REQUEST',
    en: 'Check the Star Juniors request and select Approve. A pending booking already holds the hour. Only approve once, before collecting payment.',
    ur: 'Star Juniors ki date aur waqt check kar ke Approve karein. Pending booking ka waqt pehle hi reserve hota hai. Payment se pehle approval zaroori hai.',
  },
  {
    id: 'reschedule',
    title: 'Move a booking',
    target: '.manage form:not(.mini)',
    for: 'manager',
    ref: 'MOVE',
    en: 'Move River XI to 9 AM tomorrow. Select Move booking and confirm. Price and payments stay the same. Overlapping hours are rejected.',
    ur: 'River XI ka waqt kal subah 9 baje karein. Move booking daba kar confirm karein. Rate aur payments waise hi rehte hain. Pehle se book waqt nahi milega.',
  },
  {
    id: 'redeem',
    title: 'Apply member rewards',
    target: '.staffReward',
    ref: 'POINTS',
    en: 'Demo Falcons has 100 points. With the member’s agreement, select Apply Rs. 100 off before collecting the balance. A completed member cricket booking earns 10 points.',
    ur: 'Demo Falcons ke 100 points hain. Member ki razamandi se payment se pehle Apply Rs. 100 off dabayein. Har mukammal member cricket booking par 10 points milte hain.',
  },
  {
    id: 'payment',
    title: 'Take a payment',
    target: '[data-practice="payment"]',
    ref: 'PAY',
    en: 'Record Rs. 300 cash for Green XI and confirm. Check the remaining balance. For a card or wallet, verify the transaction first and use a unique reference. The dashboard records money received separately.',
    ur: 'Green XI ke Rs. 300 cash record karke baqaya dekhein. Card ya wallet ki payment pehle verify karein aur alag reference likhein. Dashboard khud paisay transfer nahi karta.',
  },
  {
    id: 'receipt',
    title: 'Print or share a receipt',
    target: '.invoiceFormat',
    ref: 'REFUND',
    en: 'Select a print size and review the balance. Print / Save PDF supports A4, 58 mm and 80 mm. In live mode, verify the recipient before sharing on WhatsApp. Sharing is off here.',
    ur: 'Print size chunein aur baqaya dekhein. Print / Save PDF se A4, 58 mm ya 80 mm chunein. Live mode mein WhatsApp par bhejne se pehle number milayein. Demo mein sharing band hai.',
  },
  {
    id: 'complete',
    title: 'Complete a visit',
    target: '[data-practice="complete"]',
    ref: 'FINISH',
    en: 'Demo Family has paid. After the visit, check the balance and choose Complete visit. Completed bookings count as sales and cannot be cancelled.',
    ur: 'Demo Family ki payment ho chuki hai. Visit ke baad balance check karke Complete visit dabayein. Completed booking sale mein shamil hoti hai aur cancel nahi hoti.',
  },
  {
    id: 'refund',
    title: 'Record a refund',
    target: '[data-practice="refund"]',
    for: 'owner',
    ref: 'REFUND',
    en: 'City XI paid Rs. 500 cash. In real use, return money first. Practise recording Rs. 500 by the original method with a reason. Once the balance received is zero, you can cancel.',
    ur: 'City XI ne Rs. 500 cash diye hain. Asal mein paisay pehle wapas karein. Yahan Rs. 500 usi method se refund record karein aur wajah likhein. Received zero hone par cancel karein.',
  },
  {
    id: 'cancel',
    title: 'Release a slot',
    target: '[data-practice="cancel"]',
    for: 'manager',
    ref: 'CANCEL',
    en: 'Cancel the unpaid Tigers booking and confirm. Its hour becomes available again. If money was collected, the owner must first record a full refund.',
    ur: 'Tigers ki unpaid booking cancel karke confirm karein. Waqt dobara khaali ho jayega. Agar payment li thi to owner pehle poora refund record karega.',
  },
  {
    id: 'publish',
    title: 'Schedule an event',
    tab: 'Events',
    target: '.mini.panel',
    for: 'manager',
    en: 'Enter “Practice Cup” and publish for tomorrow at 6 PM. Leave Reserve cricket ground checked to block those hours. Remove a published event to release its hours. Kids’ activities are separate.',
    ur: 'Practice Cup likhein aur kal shaam 6 baje ka event publish karein. Ground block karne ke liye Reserve cricket ground select rakhein. Event hatane par waqt khaali ho jata hai.',
  },
  {
    id: 'report',
    title: 'Export the accounts',
    tab: 'Accounts',
    target: '.rangeActions',
    for: 'manager',
    en: 'Select a date range, compare net collections, sales, outstanding balances and expenses, then choose Export CSV. Practice exports are labelled DEMO.',
    ur: 'Date range lagayein. Net collections, sales, baqaya aur kharchay milayein. Export CSV se report download karein. Practice file par DEMO likha hoga.',
  },
  {
    id: 'expense',
    title: 'Record an expense',
    tab: 'Accounts',
    target: '.accounts input[name="title"]',
    for: 'manager',
    en: 'Enter “Water” as today’s expense, Rs. 100 and Cash in hand. Select Record expense. Only cash expenses reduce the cash drawer.',
    ur: 'Aaj ka kharcha Water, Rs. 100 aur Cash in hand chunein. Record expense dabayein. Drawer se sirf cash kharcha kam hota hai.',
  },
  {
    id: 'count',
    title: 'Close the cash drawer',
    tab: 'Accounts',
    target: '.accounts input[name="opening"]',
    for: 'manager',
    en: 'Enter the starting float and the cash you counted. Explain any difference and Save count. Compare expected cash with the actual drawer. Wallet and card payments are excluded.',
    ur: 'Shuru ki raqam aur ginay hue cash ko likhein. Farq ho to wajah likh kar Save count karein. Card aur wallet ki payment cash mein shamil nahi hoti.',
  },
  {
    id: 'config',
    title: 'Change prices and approval',
    tab: 'Settings',
    target: '.panel.config',
    for: 'owner',
    en: 'Change the hourly rates, day and night start times or weekend prices. Choose whether new online bookings need approval. Save settings. Existing charges stay unchanged.',
    ur: 'Ghante ka rate, din aur raat ke auqaat ya weekend rates badlein. Online booking ki approval on ya off karein. Save settings dabayein. Purani booking ka rate wohi rahega.',
  },
  {
    id: 'alerts',
    title: 'Set up booking alerts',
    target: '.alertBell',
    en: 'Open the bell and try a sample alert. On your own phone in the live dashboard, choose Enable on this phone, Allow and Send test. On iPhone, add the site to the Home Screen first. Sign out on shared devices.',
    ur: 'Bell khol kar sample alert dekhein. Apne phone par live dashboard mein Enable on this phone, Allow aur Send test dabayein. iPhone par pehle Home Screen par add karein. Shared device se sign out karein.',
  },
]
export function lessonsFor(role: StaffRole) {
  return guide.filter(
    (l) =>
      !l.for || (l.for === 'manager' ? role !== 'cashier' : role === 'owner'),
  )
}
