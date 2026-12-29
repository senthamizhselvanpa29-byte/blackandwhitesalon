import type { ReactNode } from 'react'
import '../styles.css'
export default async function Layout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ path?: string[] }>
}) {
  const ta = (await params).path?.[0] === 'ta'
  return (
    <html lang={ta ? 'ta' : 'en-IN'}>
      <body>{children}</body>
    </html>
  )
}
