import { useState } from 'react'
import {
  ArrowRight,
  CalendarClock,
  ChevronRight,
  Minus,
  Plus,
  UsersRound,
  Sun,
  Moon,
} from 'lucide-react'
import {
  type Config,
  date,
  clock,
  stamp,
  night,
  money,
  price,
  range,
} from '../lib/model'
import { venue } from '../lib/info'
import { Whats } from './shared'

export function OpeningStrip({
  times,
  settings,
  base,
  choose,
  reset,
  sync,
  refresh,
}: {
  reset: () => void
  sync: string
  refresh: () => void
  times: number[]
  settings: Config
  base: number
  choose: (t: number) => void
}) {
  return (
    <section className="kickoff" aria-label="Next available cricket slots">
      <div className="wrap">
        <div className="firstUp">
          <CalendarClock size={25} />
          <div>
            <h2>Next openings</h2>
            <span>Cricket · 1 hour · PKT</span>
            <small>1h · PKT</small>
          </div>
        </div>
        <div className="startChoices">
          {!times.length && (
            <div role="status" className="openingStatus">
              {sync === 'offline' ? (
                <button onClick={refresh}>Retry availability</button>
              ) : sync === 'ok' ? (
                'No free cricket slots in the next 90 days.'
              ) : (
                'Checking availability…'
              )}
            </div>
          )}
          {times.map((t) => {
            const Icon = night(t, settings) ? Moon : Sun
            const when =
              date(t) === date(base)
                ? 'Today'
                : date(t) === date(base + 24)
                  ? 'Tomorrow'
                  : stamp(t)
            return (
              <button key={t} onClick={() => choose(t)}>
                <span>
                  <Icon size={15} />
                  {when} · {clock(t)}
                </span>
                <strong>{money(price(0, t, settings))}</strong>
                <ChevronRight size={16} />
              </button>
            )
          })}
        </div>
        <a href="#booking" onClick={reset}>
          All times <ArrowRight size={17} />
        </a>
      </div>
    </section>
  )
}

export function TeamPlan({
  start,
  duration,
  total,
}: {
  start: number
  duration: number
  total: number
}) {
  const [players, setPlayers] = useState(10)
  const share = Math.floor(total / players)
  const extra = total % players
  const split = extra
    ? extra +
      ' × ' +
      money(share + 1) +
      ' + ' +
      (players - extra) +
      ' × ' +
      money(share)
    : players + ' × ' + money(share)
  const text = [
    'Proposed cricket match · ' + venue,
    stamp(start, true) + ' · ' + range(start, duration) + ' PKT',
    money(total) + ' for the ground',
    players + ' players: ' + split,
    'Time subject to availability.',
  ].join('\n')
  return (
    <details className="teamPlan">
      <summary>
        <UsersRound size={18} />
        Split with your team <ChevronRight size={16} />
      </summary>
      <div className="splitRow">
        <button
          type="button"
          aria-label="Fewer players"
          disabled={players <= 2}
          onClick={() => setPlayers(players - 1)}
        >
          <Minus size={16} />
        </button>
        <strong>{players} players</strong>
        <button
          type="button"
          aria-label="More players"
          disabled={players >= 30}
          onClick={() => setPlayers(players + 1)}
        >
          <Plus size={16} />
        </button>
      </div>
      <output aria-live="polite">
        {extra ? split : money(share) + ' per player'}
      </output>
      <a
        href={'https://wa.me/?text=' + encodeURIComponent(text)}
        target="_blank"
        rel="noreferrer"
      >
        <Whats />
        Share plan on WhatsApp
      </a>
    </details>
  )
}
