import './globals.css'

export const metadata = {
  title: 'Sonipat Factory - Operations Dashboard',
  description: 'Factory operations and monitoring system',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
