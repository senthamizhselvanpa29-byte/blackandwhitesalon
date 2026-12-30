import type { ReactNode } from 'react'
import '../styles.css'
import '../studio.css'
import Scissors from '@/components/Scissors'
export default async function Layout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ path?: string[] }>
}) {
  const ta = (await params).path?.[0] === 'ta'
  return (
    <html lang={ta ? 'ta' : 'en-IN'} suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if((location.pathname=='/'||location.pathname=='/ta')&&!location.hash&&!sessionStorage.getItem('salonIntro')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('intro-pending')}catch(e){}",
          }}
        />
        <Scissors />
        {children}
      </body>
    </html>
  )
}
