import type { Metadata } from 'next'
import { Geist_Mono } from 'next/font/google'
import './globals.css'
import Link from 'next/link'

const geistMono = Geist_Mono({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'guardrail',
  description: 'LLM Red-Teaming Dashboard',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${geistMono.className} bg-[#0f1117] text-gray-100`}>
        {/* Nav */}
        <nav className="border-b border-gray-800 px-8 py-4 flex items-center gap-6">
          <div className="flex items-center gap-2 mr-6">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className="font-bold text-white tracking-tight">guardrail</span>
          </div>
          <Link
            href="/"
            className="text-sm text-gray-400 hover:text-white transition-colors"
          >
            Dashboard
          </Link>
          <Link
            href="/report"
            className="text-sm text-gray-400 hover:text-white transition-colors"
          >
            Report
          </Link>
        </nav>
        {children}
      </body>
    </html>
  )
}