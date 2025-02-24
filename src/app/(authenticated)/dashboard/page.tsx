"use client"

import Link from "next/link"

export default function DashboardPage() {
    return (
        <div className="container mx-auto px-4 py-8">
            <h1 className="text-3xl font-bold mb-6">Dashboard de Administração Pública</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h2 className="text-xl font-semibold mb-2">Relatórios dos Cidadãos</h2>
                    <p className="mb-4">Novos relatórios: 25</p>
                    <p className="mb-4">Pendentes de resolução: 50</p>
                    <Link href="/authenticated/dashboard/reports" className="text-blue-600 hover:underline">
                        Ver Relatórios
                    </Link>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h2 className="text-xl font-semibold mb-2">Projetos em Andamento</h2>
                    <p className="mb-4">Projetos ativos: 10</p>
                    <p className="mb-4">Prazos próximos: 3</p>
                    <Link href="/authenticated/dashboard/projects" className="text-blue-600 hover:underline">
                        Gerenciar Projetos
                    </Link>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h2 className="text-xl font-semibold mb-2">Análises da Cidade</h2>
                    <p className="mb-4">Engajamento dos cidadãos: 75%</p>
                    <p className="mb-4">Taxa de resolução de problemas: 80%</p>
                    <Link href="/authenticated/dashboard/analytics" className="text-blue-600 hover:underline">
                        Ver Análises
                    </Link>
                </div>
            </div>
        </div>
    )
}

