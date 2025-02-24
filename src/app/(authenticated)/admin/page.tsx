"use client"

import Link from "next/link"

export default function AdminPage() {
    return (
        <div className="container mx-auto px-4 py-8">
            <h1 className="text-3xl font-bold mb-6">SPCity Admin Dashboard</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h2 className="text-xl font-semibold mb-2">Gerenciamento de Usuários</h2>
                    <p className="mb-4">Total de Usuários: 10,000</p>
                    <Link href="/authenticated/admin/users" className="text-blue-600 hover:underline">
                        Gerenciar Usuários
                    </Link>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h2 className="text-xl font-semibold mb-2">Visão Geral dos Territórios</h2>
                    <p className="mb-4">Total de Territórios: 5,000</p>
                    <Link href="/authenticated/admin/territories" className="text-blue-600 hover:underline">
                        Ver Territórios
                    </Link>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h2 className="text-xl font-semibold mb-2">Relatórios</h2>
                    <p className="mb-4">Relatórios Pendentes: 50</p>
                    <Link href="/authenticated/admin/reports" className="text-blue-600 hover:underline">
                        Revisar Relatórios
                    </Link>
                </div>
            </div>
        </div>
    )
}

