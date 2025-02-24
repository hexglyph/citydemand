"use client"

import type { ReactNode } from "react"
import { useSession } from "next-auth/react"
import { redirect } from "next/navigation"
import Link from "next/link"
import { useEffect } from "react"

export default function DashboardLayout({ children }: { children: ReactNode }) {
    const { data: session, status } = useSession()

    useEffect(() => {
        if (status !== "loading" && (!session || !session.user?.publicAdminRole)) {
            redirect("/")
        }
    }, [session, status])

    if (status === "loading") {
        return <div>Carregando...</div>
    }

    return (
        <div className="min-h-screen bg-gray-100">
            <header className="bg-blue-600 text-white shadow-sm">
                <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
                    <h2 className="text-2xl font-bold">SPCity Dashboard de Administração Pública</h2>
                    <nav>
                        <ul className="flex space-x-4">
                            <li>
                                <Link href="/authenticated/dashboard" className="hover:text-blue-200">
                                    Visão Geral
                                </Link>
                            </li>
                            <li>
                                <Link href="/authenticated/dashboard/reports" className="hover:text-blue-200">
                                    Relatórios
                                </Link>
                            </li>
                            <li>
                                <Link href="/authenticated/dashboard/projects" className="hover:text-blue-200">
                                    Projetos
                                </Link>
                            </li>
                            <li>
                                <Link href="/authenticated/dashboard/analytics" className="hover:text-blue-200">
                                    Análises
                                </Link>
                            </li>
                        </ul>
                    </nav>
                </div>
            </header>
            <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">{children}</main>
        </div>
    )
}

