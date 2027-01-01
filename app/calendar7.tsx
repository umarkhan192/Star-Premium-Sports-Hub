import { useState } from 'react'
import { clock, date, midnight, today, stamp, groundDay, price, money, timeNow, type View } from '../lib/model'

export default function Calendar7({v, book, open}: {v: View; book: (t?: number)=>void; open: (id:string)=>void}) {
  const [day,setDay]=useState(today)
  const [week,setWeek]=useState(false)
  const start=midnight(day)
  const days=Array.from({length:week?7:1},(_,i)=>groundDay(v,start+i*24))
  const move=(n:number)=>setDay(date(start+n*24))
  return <section className="panel calendar7">
    <header><div><small>GROUND MANAGEMENT</small><h2>Cricket booking calendar</h2><p>Hourly availability · Pakistan time</p></div><div className="cal7-controls"><button onClick={()=>move(week?-7:-1)} aria-label="Previous period">‹</button><input type="date" aria-label="Calendar date" value={day} onChange={e=>{if(e.target.value)setDay(e.target.value)}}/><button onClick={()=>move(week?7:1)} aria-label="Next period">›</button><button onClick={()=>setDay(today())}>Today</button><button aria-pressed={!week} onClick={()=>setWeek(false)}>Day</button><button aria-pressed={week} onClick={()=>setWeek(true)}>Week</button></div></header>
    <div className="cal7-legend">Available · Pending · Confirmed · Completed · Blocked · Past</div>
    <div className="cal7-scroll"><div className="cal7-grid" style={{gridTemplateColumns:`64px repeat(${days.length}, minmax(${week?125:200}px,1fr))`}}>
    <div>Time</div>{days.map((d,i)=><strong key={i}>{stamp(start+i*24)}<small>{d.reserved}h reserved</small></strong>)}
    {Array.from({length:24},(_,h)=><div className="cal7-row" key={h}><span>{clock(h)}</span>{days.map((d,i)=>{const {t,booking,event}=d.timeline[h];const past=t<Math.ceil(timeNow());const future=t<=Math.floor(timeNow())+24*90;const state=booking?booking.status:event?'Blocked':past?'Past':!future?'Outside window':'Available';return <button key={i} className={'cal7-slot '+state.toLowerCase().replace(' ','-')} disabled={!booking&&(!!event||past||!future)} onClick={()=>booking?open(booking.id):book(t)}><b>{state}</b><small>{booking?booking.name:event?event.title:state==='Available'?money(price(0,t,v.settings)):'—'}</small></button>})}</div>)}
    </div></div>
  </section>
}
