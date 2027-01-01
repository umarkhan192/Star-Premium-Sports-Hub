import { useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  CircleUserRound,
  Clock3,
  Languages,
  MapPin,
  Ticket,
  Trophy,
  UserRoundPlus,
  X,
} from 'lucide-react'
import { photo } from '../lib/info'
import { Modal } from './shared'

export const tourKey = 'star-visitor-tour-v1'
const stops = [
  {
    target: '',
    icon: MapPin,
    en: [
      'Welcome to Star Premium',
      'Here for a match or a family day out? Take a quick look at our ground, booking times and member rewards.',
    ],
    ur: [
      'Star Premium mein khush aamdeed',
      'Match khelna hai ya bachon ke saath aana hai? Dekhein ke ground kaise book karna hai aur points kaise milte hain.',
    ],
  },
  {
    target: '#booking .sports',
    icon: Trophy,
    en: [
      'Choose your activity',
      'Reserve the whole cricket ground for your team. For slides or jumping, choose the number of children. Kids can play during a match, too.',
    ],
    ur: [
      'Activity chunein',
      'Cricket ke liye poora ground book hota hai. Slides ya jumping ke liye bachon ki tadaad chunein. Match ke dauran bhi bachay khel sakte hain.',
    ],
  },
  {
    target: '#booking .dates',
    icon: CalendarDays,
    en: [
      'Find a time that fits',
      'Choose a date and duration, then pick a free start time. Day and Night filters show the hourly rates in Pakistan time.',
    ],
    ur: [
      'Din aur waqt chunein',
      'Date aur kitne ghante khelna hai, ye chunein. Phir khaali waqt par tap karein. Day aur Night se alag rates dekh sakte hain. Waqt Pakistan ka hai.',
    ],
  },
  {
    target: '#booking .summary .total',
    icon: Ticket,
    en: [
      'Check the total',
      'Select a slot to see the price. For cricket, use “Split with your team” to work out each player’s share. Continue to review your details and pay at the venue.',
    ],
    ur: [
      'Total check karein',
      'Slot chunne par qeemat dikhegi. Cricket ke liye “Split with your team” se har khiladi ka hissa dekhein. Continue dabayein aur payment venue par karein.',
    ],
  },
  {
    target: '#events .sectionTitle',
    icon: Clock3,
    en: [
      'See what’s on',
      'Check Events for tournaments and ground closures. Scroll down for photos, directions and the venue’s WhatsApp number.',
    ],
    ur: [
      'Events aur raasta dekhein',
      'Events mein tournaments aur ground ke band auqaat dekhein. Neeche tasveerein, location aur WhatsApp number hain.',
    ],
  },
  {
    target: '#membership .wrap',
    icon: UserRoundPlus,
    en: [
      'Earn points as you play',
      'Sign in before booking to track your visits. Each completed cricket booking earns 10 points. Ask staff to apply 100 points for Rs. 100 off.',
    ],
    ur: [
      'Har match par points lein',
      'Booking se pehle sign in karein. Har mukammal cricket booking par 10 points milte hain. 100 points par staff se Rs. 100 ki chhoot lein.',
    ],
  },
]
export function VisitorTour({
  finish,
  member,
}: {
  finish: (action: 'close' | 'book' | 'register') => void
  member: boolean
}) {
  const [step, go] = useState(0)
  const [urdu, change] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null),
    card = useRef<HTMLDivElement>(null),
    ring = useRef<HTMLDivElement>(null)
  const current = stops[step],
    last = step === stops.length - 1
  const [heading, copy] = urdu ? current.ur : current.en
  const Icon = current.icon
  useLayoutEffect(() => {
    const d = dialog.current!
    const y = window.scrollY,
      original = document.body.style.overflow
    d.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      d.close()
      document.body.style.overflow = original
      window.scrollTo({ top: y, behavior: 'instant' })
    }
  }, [])
  useLayoutEffect(() => {
    const panel = card.current!,
      marker = ring.current!,
      shell = dialog.current!
    const el = current.target
      ? document.querySelector<HTMLElement>(current.target)
      : null
    const place = () => {
      const h = shell.clientHeight,
        w = shell.clientWidth,
        ph = panel.offsetHeight,
        pw = panel.offsetWidth
      let left = (w - pw) / 2,
        top = (h - ph) / 2
      marker.hidden = true
      if (el && el.offsetHeight > 0 && h > ph + 162) {
        const upper = Math.min(104, Math.round(h * 0.16))
        const height = Math.min(el.offsetHeight + 14, h - ph - upper - 50)
        const ideal = upper + Math.max(0, (h - upper - height - ph - 40) / 2)
        window.scrollTo({
          top: window.scrollY + el.getBoundingClientRect().top - ideal - 7,
          behavior: 'instant',
        })
        const box = el.getBoundingClientRect()
        const l = Math.max(8, box.left - 7),
          t = Math.max(upper - 8, box.top - 7)
        const width = Math.min(w - 8, box.right + 7) - l
        if (
          height > 25 &&
          width > 10 &&
          (t + height + ph + 26 < h || t > ph + 30)
        ) {
          marker.hidden = false
          Object.assign(marker.style, {
            top: t + 'px',
            left: l + 'px',
            width: width + 'px',
            height: height + 'px',
          })
          left = Math.max(12, Math.min(w - pw - 12, l + (width - pw) / 2))
          top = t + height + ph + 26 < h ? t + height + 15 : t - ph - 15
        }
      }
      shell.dataset.focused = String(!marker.hidden)
      Object.assign(panel.style, {
        left: left + 'px',
        top: Math.max(8, top) + 'px',
      })
    }
    panel.scrollTop = 0
    place()
    const resize = new ResizeObserver(place)
    resize.observe(panel)
    if (el) resize.observe(el)
    window.addEventListener('resize', place)
    return () => {
      resize.disconnect()
      window.removeEventListener('resize', place)
    }
  }, [current, urdu])
  return (
    <dialog
      className="hubTour"
      ref={dialog}
      aria-labelledby="tourTitle"
      aria-describedby="tourCopy"
      onCancel={() => finish('close')}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' && !last) go(step + 1)
        if (e.key === 'ArrowLeft' && step > 0) go(step - 1)
      }}
    >
      <div className="tourFocus" ref={ring} aria-hidden="true" hidden />
      <div className="tourCard" ref={card}>
        {!step && (
          <div className="tourPhoto">
            <img
              src={photo('samundri.webp')}
              alt="The floodlit cricket ground in Samundri"
            />
            <span>
              <MapPin size={15} /> Canal Road, Samundri
            </span>
          </div>
        )}
        <button
          type="button"
          className="tourDismiss"
          aria-label="Close tour"
          onClick={() => finish('close')}
        >
          <X size={19} />
        </button>
        <div className="tourContent">
          <div className="tourHeader">
            <span>
              <Icon size={16} />{' '}
              {step
                ? urdu
                  ? 'Website tour'
                  : 'Quick tour'
                : 'Star Premium Sports Hub'}
            </span>
            <button onClick={() => change(!urdu)}>
              <Languages size={16} />
              {urdu ? 'English' : 'Roman Urdu'}
            </button>
          </div>
          <div aria-live="polite" aria-atomic="true">
            <h2 id="tourTitle">{heading}</h2>
            <p id="tourCopy">{copy}</p>
          </div>
          {last && !member && (
            <button className="tourJoin" onClick={() => finish('register')}>
              <UserRoundPlus size={16} />
              {urdu ? 'Account banayein' : 'Create account'}
              <ChevronRight size={16} />
            </button>
          )}
          <div
            className="tourProgress"
            aria-label={'Step ' + (step + 1) + ' of ' + stops.length}
          >
            {stops.map((item, i) => (
              <span key={item.target} data-active={i <= step} />
            ))}
            <b>
              {step + 1} / {stops.length}
            </b>
          </div>
          <div className="tourActions">
            {step > 0 ? (
              <button onClick={() => go(step - 1)}>
                <ArrowLeft size={17} />
                {urdu ? 'Peechay' : 'Back'}
              </button>
            ) : (
              <button onClick={() => finish('close')}>
                {urdu ? 'Tour chhorein' : 'Skip tour'}
              </button>
            )}
            <button
              className="primary"
              onClick={() => (last ? finish('book') : go(step + 1))}
            >
              {last
                ? urdu
                  ? 'Slot chunein'
                  : 'Find a slot'
                : step
                  ? urdu
                    ? 'Agla'
                    : 'Next'
                  : urdu
                    ? 'Tour shuru karein'
                    : 'Start tour'}{' '}
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      </div>
    </dialog>
  )
}

export function BookingChoice({
  activity,
  when,
  price,
  choose,
  close,
  cricket,
}: {
  activity: string
  when: string
  price: string
  choose: (s: 'register' | 'signIn' | 'checkout') => void
  close: () => void
  cricket: boolean
}) {
  return (
    <Modal title="Before you book" close={close}>
      <div className="bookingChoice">
        <div className="choiceSlot">
          <CalendarDays size={23} />
          <div>
            <b>{activity}</b>
            <span>{when}</span>
          </div>
          <strong>{price}</strong>
        </div>
        <h3>Create your account</h3>
        <p>Save your details and track bookings from any phone.</p>
        {cricket && (
          <div className="choiceReward">
            <Check size={16} />
            Earn 10 points when this match is completed.
          </div>
        )}
        <button className="primary full" onClick={() => choose('register')}>
          <UserRoundPlus size={18} /> Create account <ArrowRight size={18} />
        </button>
        <button className="ghost full" onClick={() => choose('signIn')}>
          <CircleUserRound size={18} /> Already a member? Sign in
        </button>
        <button className="choiceGuest" onClick={() => choose('checkout')}>
          Continue as guest <ChevronRight size={16} />
        </button>
        <small>
          Your time stays selected. The slot is only reserved once your booking
          is submitted successfully.
        </small>
      </div>
    </Modal>
  )
}
