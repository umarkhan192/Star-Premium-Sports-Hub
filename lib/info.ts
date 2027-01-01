export const venue = 'Star Premium Sports Hub'
export const contact = '0335 6260533'
export const chat = 'https://wa.me/923356260533'
export const email = 'starpremiumindoor@gmail.com'
export const address = 'Canal Road, near Sakhi Shabaz Garden, Samundri'
export const map =
  'https://www.google.com/maps/search/?api=1&query=' +
  encodeURIComponent(venue + ', ' + address + ', Pakistan')
export const photo = (name: string) =>
  (globalThis as { starAssets?: Record<string, string> }).starAssets?.[name] ||
  '/' + name
