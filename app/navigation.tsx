import { useEffect, useRef, useState } from 'react'
import {
  ArrowUp,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CircleUserRound,
  House,
  Compass,
  Images,
  LayoutDashboard,
  LogIn,
  Mail,
  MapPin,
  Menu,
  Phone,
  Ticket,
  Trophy,
  UserRound,
  UserRoundPlus,
  X,
} from 'lucide-react'
import { address, chat, contact, email, map, venue } from '../lib/info'
import { activities, money, type View, type Config } from '../lib/model'
import { Logo, Whats } from './shared'
export const navigation = [
  ['home', 'Home'],
  ['booking', 'Booking'],
  ['events', 'Events'],
  ['gallery', 'Gallery'],
  ['contact', 'Contact'],
]

export function Sport({ i }: { i: number }) {
  return (
    <svg
      className="sport"
      viewBox="0 0 32 32"
      stroke="currentColor"
      strokeWidth="1.9"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {i === 0 ? (
        <>
          <path d="M4 22 17 9q1-1 2 0l4 4q1 1 0 2L10 28q-1 1-2 0l-4-4q-1-1 0-2ZM20.5 10.5l7-7 2 2-7 7M9 19l4 4" />
          <circle cx="24" cy="24" r="4.4" />
          <path d="M22 20q4 3 4 8" />
        </>
      ) : i === 1 ? (
        <>
          <path d="M3 28V8a3 3 0 0 1 6 0v20M3 13h6M3 19h6M3 25h6M9 10c12 0 6 13 20 13v4C12 28 18 14 9 15M12 10V7a3 3 0 0 1 6 0v4" />
        </>
      ) : (
        <>
          <ellipse cx="16" cy="23" rx="13" ry="3.4" />
          <path d="M4 25v4m24-4v4M16 10v5m-6-7 6 4 6-4m-12 12 6-5 5 3 2-3" />
          <circle cx="16" cy="5" r="2.6" />
        </>
      )}
    </svg>
  )
}

type NavigationProps = {
  active: string
  settings: Config
  member: View['member']
  staff: boolean
  hideDock: boolean
  hasSlip: boolean
  onTour?: () => void
  onAccount: () => void
  onRegister: () => void
  onSlip: () => void
  onStaff: () => void
  onActivity: (i: number) => void
}
const shortcuts = [House, CalendarDays, Trophy, Images, MapPin]
export function SiteNav({
  active,
  settings: c,
  member,
  staff,
  hideDock,
  hasSlip,
  onTour,
  onAccount,
  onRegister,
  onSlip,
  onStaff,
  onActivity,
}: NavigationProps) {
  const [panel, setPanel] = useState<'sports' | 'guest' | 'drawer' | ''>('')
  const [scrolled, shadow] = useState(false)
  const root = useRef<HTMLElement>(null)
  const drawer = useRef<HTMLDialogElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const sportsButton = useRef<HTMLButtonElement>(null)
  const guestButton = useRef<HTMLButtonElement>(null)
  const close = () => setPanel('')
  const current = (id: string) => (active === id ? 'location' : undefined)
  const expanded = panel === 'drawer'
  useEffect(() => {
    const measure = () => shadow(window.scrollY > 14)
    measure()
    window.addEventListener('scroll', measure, { passive: true })
    const compact = window.matchMedia('(max-width:1020px)')
    compact.addEventListener('change', close)
    return () => {
      window.removeEventListener('scroll', measure)
      compact.removeEventListener('change', close)
    }
  }, [])
  useEffect(() => {
    if (panel !== 'sports' && panel !== 'guest') return
    function outside(e: Event) {
      if (e.target instanceof Node && !root.current?.contains(e.target)) close()
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        ;(panel === 'sports' ? sportsButton : guestButton).current?.focus()
        close()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [panel])
  useEffect(() => {
    if (!expanded) return
    const d = drawer.current!
    const previous = document.body.style.overflow
    const trigger = menuButton.current
    d.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      d.close()
      document.body.style.overflow = previous
      trigger?.focus({ preventScroll: true })
    }
  }, [expanded])
  function run(fn: () => void) {
    close()
    fn()
  }
  function actionRow(label: string, Icon: typeof Ticket, fn: () => void) {
    return (
      <button className="personalRow" onClick={() => run(fn)}>
        <Icon />
        {label}
        <ChevronRight />
      </button>
    )
  }
  const actions = (
    <>
      {staff ? (
        actionRow('Dashboard', LayoutDashboard, onStaff)
      ) : (
        <>
          {actionRow(
            member ? 'My account' : 'Member login',
            UserRound,
            onAccount,
          )}
          {!member && actionRow('Create account', UserRoundPlus, onRegister)}
          {hasSlip && actionRow('My booking', Ticket, onSlip)}
          {onTour && actionRow('Website tour', Compass, onTour)}
          {actionRow('Staff login', LogIn, onStaff)}
        </>
      )}
    </>
  )
  const option = (i: number) => (
    <a
      key={i}
      className="sportOption"
      href="#booking"
      onClick={() => {
        close()
        onActivity(i)
      }}
    >
      <Sport i={i} />
      <span>
        {activities[i]}
        <small>
          {i === 0
            ? money(c.day) + ' day · ' + money(c.night) + ' night'
            : money(i === 1 ? c.slides : c.jumping) + ' per child / hour'}
        </small>
      </span>
      <ChevronRight />
    </a>
  )
  return (
    <>
      <a href="#booking" className="skipToSlots">
        Skip to booking
      </a>
      <header
        data-hub-version="5"
        className={'mast' + (scrolled ? ' elevated' : '')}
        ref={root}
      >
        <div className="wrap mastRow">
          <a
            className="logoLink"
            aria-label={venue + ' home'}
            href="#home"
            onClick={close}
          >
            <Logo />
          </a>
          <div
            role="navigation"
            aria-label="Main navigation"
            className="siteLinks"
          >
            <a href="#home" aria-current={current('home')} onClick={close}>
              Home
            </a>
            <div
              className="popHost"
              onBlur={(e) => {
                if (
                  panel === 'sports' &&
                  e.relatedTarget &&
                  !e.currentTarget.contains(e.relatedTarget)
                )
                  close()
              }}
            >
              <button
                ref={sportsButton}
                aria-expanded={panel === 'sports'}
                aria-controls="activityList"
                aria-current={current('booking')}
                onClick={() => setPanel(panel === 'sports' ? '' : 'sports')}
              >
                Activities <ChevronDown />
              </button>
              <div
                className="navPanel sportList"
                id="activityList"
                hidden={panel !== 'sports'}
              >
                {activities.map((_, i) => option(i))}
              </div>
            </div>
            {navigation.slice(2).map(([id, name]) => (
              <a
                key={id}
                href={'#' + id}
                aria-current={current(id)}
                onClick={close}
              >
                {name}
              </a>
            ))}
          </div>
          <div className="mastTools">
            <div
              className="popHost"
              onBlur={(e) => {
                if (
                  panel === 'guest' &&
                  e.relatedTarget &&
                  !e.currentTarget.contains(e.relatedTarget)
                )
                  close()
              }}
            >
              {member || staff ? (
                <button
                  className="signedIn"
                  onClick={() => run(staff ? onStaff : onAccount)}
                >
                  {member ? (
                    <span className="userInitial">
                      {member.name.slice(0, 1).toUpperCase()}
                    </span>
                  ) : (
                    <LayoutDashboard />
                  )}
                  {staff ? 'Dashboard' : member?.points + ' pts'}
                </button>
              ) : (
                <button
                  className="accountPicker"
                  ref={guestButton}
                  aria-expanded={panel === 'guest'}
                  aria-controls="loginList"
                  onClick={() => setPanel(panel === 'guest' ? '' : 'guest')}
                >
                  <UserRound size={18} />
                  Sign in
                  <ChevronDown />
                </button>
              )}
              <div
                className="navPanel loginList"
                id="loginList"
                hidden={panel !== 'guest'}
              >
                {actions}
              </div>
            </div>
            <a className="headerBook" href="#booking" onClick={close}>
              <CalendarDays size={18} />
              Book a slot
            </a>
            <a
              className="headContact"
              href={chat}
              aria-label="WhatsApp the hub"
              target="_blank"
              rel="noreferrer"
            >
              <Whats />
            </a>
            <button
              className="drawerOpen"
              ref={menuButton}
              aria-expanded={expanded}
              aria-controls="menuSheet"
              onClick={() => setPanel('drawer')}
              aria-label="Open menu"
            >
              <Menu size={24} />
            </button>
          </div>
        </div>
      </header>
      <dialog
        className="menuSheet"
        id="menuSheet"
        aria-label="Venue menu"
        ref={drawer}
        onCancel={close}
        onClick={(e) => {
          if (e.target === e.currentTarget) close()
        }}
      >
        <div className="menuInner">
          <div className="drawerHead">
            <Logo />
            <button aria-label="Close menu" onClick={close}>
              <X />
            </button>
          </div>
          <div className="drawerBody">
            <div className="drawerAccount">
              {member ? (
                <>
                  <b>{member.name}</b>
                  <small>
                    {member.points} points · {member.id}
                  </small>
                </>
              ) : null}
              {actions}
            </div>
            <h3>Book an activity</h3>
            {activities.map((_, i) => option(i))}
            <h3>Explore</h3>
            <div role="navigation" aria-label="Venue links">
              {navigation
                .filter(([id]) => id !== 'booking')
                .map(([id, name]) => {
                  const Icon =
                    shortcuts[navigation.findIndex(([key]) => key === id)]
                  return (
                    <a
                      key={id}
                      className="personalRow"
                      onClick={close}
                      href={'#' + id}
                      aria-current={current(id)}
                    >
                      <Icon />
                      {name}
                      <ChevronRight />
                    </a>
                  )
                })}
            </div>
            <div className="drawerContact">
              <a href="tel:+923356260533">
                <Phone />
                {contact}
              </a>
              <a href={map} target="_blank" rel="noreferrer">
                Directions <ArrowUpRight />
              </a>
            </div>
          </div>
        </div>
      </dialog>
      {!hideDock && !expanded && (
        <div
          className="hubDock"
          role="navigation"
          aria-label="Quick navigation"
        >
          {navigation.slice(0, 4).map(([id, name], i) => {
            const Icon = shortcuts[i]
            return (
              <a key={id} href={'#' + id} aria-current={current(id)}>
                <Icon />
                {name}
              </a>
            )
          })}
          <button onClick={staff ? onStaff : onAccount}>
            {staff ? <LayoutDashboard /> : <CircleUserRound />}
            {staff ? 'Dashboard' : 'Account'}
          </button>
        </div>
      )}
    </>
  )
}

export function VenueFooter({
  staff,
  demo,
  onTour,
  onStaff,
}: {
  staff: boolean
  demo: boolean
  onTour: () => void
  onStaff: () => void
}) {
  return (
    <footer id="contact">
      <div className="wrap">
        <div className="venueContacts">
          <div className="venueMark">
            <a href="#home" aria-label={venue + ' home'}>
              <Logo />
            </a>
            <span className="venueHours">Open 24/7</span>
          </div>
          <a
            className="venueLocation"
            href={map}
            target="_blank"
            rel="noreferrer"
            aria-label={'Get directions to ' + address}
          >
            <MapPin size={19} />
            <span>
              <b>
                Canal Road, Samundri <ArrowUpRight size={15} />
              </b>
              <small>Near Sakhi Shabaz Garden</small>
            </span>
          </a>
          <a className="venueCall" href="tel:+923356260533">
            <Phone size={17} />
            {contact}
          </a>
          <a className="venueMail" href={'mailto:' + email}>
            <Mail size={17} />
            {email}
          </a>
          <a className="venueChat" href={chat} target="_blank" rel="noreferrer">
            <Whats /> WhatsApp
          </a>
        </div>
        <div className="venueLinks">
          <div role="navigation" aria-label="Help and staff">
            <button onClick={onTour}>Website tour</button>
            {!demo && <a href="/staff-demo">Staff demo</a>}
            <button onClick={onStaff}>
              {staff ? 'Dashboard' : 'Staff login'}
            </button>
          </div>
          <div className="venueCredit">
            <a
              href="https://umar-portfolio-liart.vercel.app"
              target="_blank"
              rel="noreferrer"
            >
              Designed &amp; Developed by <strong style={{ fontWeight: 800 }}>Umar Khan</strong> <ArrowUpRight size={14} />
            </a>
            <a
              href="https://wa.me/923235263675"
              target="_blank"
              rel="noreferrer"
              aria-label="Website enquiries on WhatsApp, 0323 5263675"
            >
              Hire me · Website &amp; software enquiries <ArrowUpRight size={14} />
            </a>
          </div>
          <a className="venueTop" href="#home" aria-label="Back to top">
            <ArrowUp size={18} />
          </a>
        </div>
      </div>
    </footer>
  )
}
