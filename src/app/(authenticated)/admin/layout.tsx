"use client"

import type { ReactNode } from "react"
import { useSession } from "next-auth/react"
import { redirect } from "next/navigation"
import Link from "next/link"
import { useEffect } from "react"

export default function AdminLayout({ children }: { children: ReactNode }) {
    const { data: session, status } = useSession()

    useEffect(() => {
        if (status !== "loading" && (!session || !session.user?.role)) {
            redirect("/")
        }
    }, [session, status])

    if (status === "loading") {
        return <div>Carregando...</div>
    }

    return (
        <div className="min-h-screen bg-gray-100">
            <header className="bg-indigo-600 text-white shadow-sm">
                <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
                    <h2 className="text-2xl font-bold">SPCity Admin</h2>
                    <nav>
                        <ul className="flex space-x-4">
                            <li>
                                <Link href="/authenticated/admin" className="hover:text-indigo-200">
                                    Dashboard
                                </Link>
                            </li>
                            <li>
                                <Link href="/authenticated/admin/users" className="hover:text-indigo-200">
                                    Usuários
                                </Link>
                            </li>
                            <li>
                                <Link href="/authenticated/admin/territories" className="hover:text-indigo-200">
                                    Territórios
                                </Link>
                            </li>
                            <li>
                                <Link href="/authenticated/admin/reports" className="hover:text-indigo-200">
                                    Relatórios
                                </Link>
                            </li>
                        </ul>
                    </nav>
                </div>
            </header>
            <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">{children}</main>
        </div>
    );
}