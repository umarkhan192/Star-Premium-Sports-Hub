import './styles.css'
import './venue.css'
import './desk.css'
import './club.css'
import './matchday.css'
import './owner6.css'
import './calendar7.css'
import './counter8.css'
import './invoice8.css'
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#ffffff',
}
export const metadata = {
  title: 'Star Premium Sports Hub • Samundri',
  description:
    'Book 24-hour indoor cricket, kids’ slides and jumping on Canal Road, Samundri. Find upcoming tournaments and events.',
  icons: { icon: '/badge.png' },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
