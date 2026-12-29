import '@fontsource-variable/inter'
import '@fontsource-variable/manrope'
import './globals.css'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { Toasts } from '@/lib/ui'

export const metadata: Metadata = { title: 'CleenFleet Council', description: 'Run every route. Resolve every report.' }
const theme = "try{if(localStorage.getItem('cf.dark')==='1')document.documentElement.dataset.theme='dark'}catch(e){}"
export default function Root({ children }: { children: ReactNode }) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: theme }} /></head><body>{children}<Toasts /></body></html>
}
