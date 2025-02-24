"use client"

import type { ReactNode } from "react"
import { SessionProvider } from "next-auth/react"

export default function AuthenticatedLayout({ children }: { children: ReactNode }) {
    return (
        <SessionProvider>
            <div className="min-h-screen bg-gray-100">
                <header className="bg-white shadow-sm">
                    <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8">
                        <h2 className="text-xl font-semibold text-gray-800">SPCity Authenticated Area</h2>
                    </div>
                </header>
                <main>{children}</main>
                <footer className="bg-white border-t mt-8">
                    <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8">
                        <p className="text-center text-gray-500 text-sm">© 2025 SPCity. All rights reserved.</p>
                    </div>
                </footer>
            </div>
        </SessionProvider>
    )
}

