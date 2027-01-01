import { useCallback, useEffect, useRef, useState } from 'react'
import { BellRing, Smartphone, Check, Send } from 'lucide-react'

type Info = {
  publicKey: string
  enabled: boolean
  count: number
  summaries?: { role: string; count: number }[]
}
type Operation = 'status' | 'enable' | 'test' | 'disable' | 'reset'
function decode(key: string) {
  const binary = atob(
    key.replace(/-/g, '+').replace(/_/g, '/') +
      '='.repeat((4 - (key.length % 4)) % 4),
  )
  return Uint8Array.from(binary, (c) => c.charCodeAt(0))
}
async function settings(
  role: string,
  op: Operation,
  data: object = {},
): Promise<Info> {
  const response = await fetch('/api/push', {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'x-hub': '1', 'content-type': 'application/json' },
    body: JSON.stringify({ op, expectedRole: role, ...data }),
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Please try again.')
  return result
}
function unavailable() {
  if (!window.isSecureContext)
    return 'Open the secure HTTPS website to turn on alerts.'
  const ios =
    /iP(hone|ad|od)/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (
    ios &&
    !matchMedia('(display-mode: standalone)').matches &&
    !(navigator as Navigator & { standalone?: boolean }).standalone
  )
    return 'On iPhone or iPad (16.4+), open in Safari, tap Share → Add to Home Screen, then open the new icon and sign in.'
  if (
    !('serviceWorker' in navigator) ||
    !('PushManager' in window) ||
    !('Notification' in window)
  )
    return 'Use an updated mobile browser that supports Web Push.'
  return ''
}
function explain(e: unknown) {
  if (e instanceof DOMException || e instanceof TypeError)
    return 'Check the connection and notification permissions, then try again.'
  return e instanceof Error ? e.message : 'Please try again.'
}
export default function PhoneAlerts({
  role,
  visible,
}: {
  role: string
  visible: boolean
}) {
  const [info, setInfo] = useState<Info>()
  const [warning, warn] = useState('')
  const [hint, showHint] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [blocked, setBlocked] = useState(false)
  const registry = useRef<ServiceWorkerRegistration | null>(null)
  const seq = useRef(0)
  const load = useCallback(async () => {
    const n = ++seq.current
    setNote('')
    warn('')
    setBusy(true)
    const reason = unavailable()
    showHint(reason)
    try {
      let endpoint = ''
      if (!reason) {
        setBlocked(Notification.permission === 'denied')
        const reg = await navigator.serviceWorker.getRegistration('/')
        const sub = await reg?.pushManager.getSubscription()
        if (reg?.active?.scriptURL === location.origin + '/staff-push.js') {
          registry.current = reg
          endpoint = sub?.endpoint || ''
        }
      }
      const value = await settings(role, 'status', { endpoint })
      if (n === seq.current) setInfo(value)
    } catch (e) {
      if (n === seq.current) warn(explain(e))
    } finally {
      if (n === seq.current) setBusy(false)
    }
  }, [role])
  useEffect(() => {
    if (visible) void load()
    return () => {
      seq.current++
    }
  }, [visible, load])
  async function change(op: Operation, target?: string) {
    if (busy || !info) return
    if (
      op === 'reset' &&
      !window.confirm(
        'Stop alerts on all ' +
          target +
          ' phones? Each phone will need to enable again.',
      )
    )
      return
    const n = ++seq.current
    setBusy(true)
    warn('')
    setNote('')
    try {
      let reg = registry.current
      let sub: PushSubscription | null = null
      if (op === 'enable') {
        // The permission prompt must follow a direct tap, particularly on iOS.
        const permission = await Notification.requestPermission()
        setBlocked(permission === 'denied')
        if (permission !== 'granted')
          throw Error('Allow notifications on this phone, then try again.')
        reg = await navigator.serviceWorker.register('/staff-push.js', {
          scope: '/',
          updateViaCache: 'none',
        })
        await Promise.race([
          navigator.serviceWorker.ready,
          new Promise<never>((_, reject) =>
            setTimeout(
              () => reject(Error('Could not start notifications. Try again.')),
              12000,
            ),
          ),
        ])
        registry.current = reg
        sub = await reg.pushManager.getSubscription()
        const key = decode(info.publicKey)
        if (sub) {
          const existing = sub.options.applicationServerKey
          if (
            !existing ||
            existing.byteLength !== key.byteLength ||
            !new Uint8Array(existing).every((b, i) => b === key[i])
          ) {
            await sub.unsubscribe()
            sub = null
          }
        }
        sub ??= await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: key,
        })
      } else if (reg) {
        sub = await reg.pushManager.getSubscription()
      }
      if (op === 'test' && !sub)
        throw Error(
          'This subscription is no longer active. Refresh and enable again.',
        )
      const result = await settings(role, op, {
        subscription: op === 'enable' ? sub?.toJSON() : undefined,
        endpoint: sub?.endpoint,
        target,
      })
      if (op === 'disable' || (op === 'reset' && target === role))
        await sub?.unsubscribe().catch(() => false)
      if (n === seq.current) {
        setInfo(result)
        setNote(
          op === 'enable'
            ? 'Alerts enabled. Send a test to check this phone.'
            : op === 'test'
              ? 'Test accepted by the push service. Check this phone’s notifications.'
              : op === 'disable'
                ? 'Alerts are off on this phone.'
                : 'Phone registrations cleared for ' + target + '.',
        )
      }
    } catch (e) {
      if (n === seq.current) warn(explain(e))
    } finally {
      if (n === seq.current) setBusy(false)
    }
  }
  const active = !!info?.enabled && !blocked
  return (
    <section className="phonePush" aria-label="Mobile alerts">
      <div className="phoneHeading">
        <Smartphone size={18} />
        <b>Mobile alerts</b>
        <span data-on={active}>
          {busy ? 'Checking…' : active ? 'On' : 'Off'}
        </span>
      </div>
      <p>
        {hint ||
          (blocked
            ? 'Notifications are blocked. Allow them in browser and phone settings, then refresh.'
            : 'Get booking times on your lock screen even when this site is closed. Sign out to stop alerts on this phone.')}
      </p>
      {info && !hint && (
        <div className="phoneButtons">
          {active && (
            <button
              type="button"
              disabled={busy}
              onClick={() => change('test')}
            >
              <Send size={15} />
              Send test
            </button>
          )}
          {(info.enabled || !blocked) && (
            <button
              type="button"
              className={info.enabled ? 'phoneOff' : ''}
              disabled={busy}
              onClick={() => change(info.enabled ? 'disable' : 'enable')}
            >
              {!info.enabled && <BellRing size={16} />}
              {info.enabled ? 'Turn off' : 'Enable on this phone'}
            </button>
          )}
        </div>
      )}
      {warning && <p role="alert">{warning}</p>}
      {(warning || blocked) && (
        <button
          className="phoneRetry"
          type="button"
          disabled={busy}
          onClick={load}
        >
          Refresh status
        </button>
      )}
      {note && (
        <p role="status">
          <Check size={15} />
          {note}
        </p>
      )}
      {info?.summaries && (
        <details>
          <summary>Manage staff phones</summary>
          {info.summaries.map((s) => (
            <div className="phoneRole" key={s.role}>
              <span>
                {s.role} · {s.count}
              </span>
              <button
                type="button"
                disabled={!s.count || busy}
                onClick={() => change('reset', s.role)}
              >
                Reset phones
              </button>
            </div>
          ))}
        </details>
      )}
    </section>
  )
}
