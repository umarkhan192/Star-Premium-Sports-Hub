import './styles.css'
import './venue.css'
import './desk.css'
import './club.css'
import './matchday.css'
import './owner6.css'
import './calendar7.css'
import './counter8.css'
import './invoice8.css'
import './stadium.css'
import './phonePush.css'
import './welcome.css'
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#ffffff',
}
const title = 'Indoor Cricket in Samundri | Star Premium Sports Hub'
const description =
  'Check available hours and reserve the indoor cricket ground on Canal Road, Samundri. Open 24/7 with slides and jumping for kids.'
const image = {
  url: '/samundri.webp',
  width: 1536,
  height: 1024,
  alt: 'Star Premium Sports Hub in Samundri at dusk, edited exterior photo',
}
export const metadata = {
  metadataBase: new URL(
    'https://' +
      (process.env.VERCEL_PROJECT_PRODUCTION_URL ||
        'star-premium-sports-hub.vercel.app'),
  ),
  title,
  description,
  openGraph: {
    title,
    description,
    type: 'website',
    siteName: 'Star Premium Sports Hub',
    images: [image],
  },
  twitter: { card: 'summary_large_image', title, description, images: [image] },
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'Star Hub' },
  icons: { icon: '/badge.png', apple: '/star-192.png' },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
