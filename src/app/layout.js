import './globals.css'

export const metadata = {
  title: 'Sonipat Factory - Operations Dashboard',
  description: 'Factory operations and monitoring system',
  icons: {
    icon: '/jaishil_logo.jpeg',
    shortcut: '/jaishil_logo.jpeg',
    apple: '/jaishil_logo.jpeg',
  },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/jaishil_logo.jpeg" type="image/jpeg" />
        <link rel="shortcut icon" href="/jaishil_logo.jpeg" type="image/jpeg" />
        <link rel="apple-touch-icon" href="/jaishil_logo.jpeg" />
      </head>
      <body>{children}</body>
    </html>
  )
}
