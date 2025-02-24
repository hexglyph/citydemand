import Link from "next/link"
import type { ReactNode } from "react"

export default function PublicLayout({ children }: { children: ReactNode }) {
    return (
        <div className="min-h-screen bg-gray-100">
            <header className="bg-white shadow-sm">
                <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8">
                    <nav className="flex justify-between items-center">
                        <Link href="/" className="text-2xl font-bold text-gray-800">
                            SPCity
                        </Link>
                        <ul className="flex space-x-4">
                            <li>
                                <Link href="/sp" className="text-gray-600 hover:text-gray-800">
                                    Mapa
                                </Link>
                            </li>
                            <li>
                                <Link href="/informacoes-publicas" className="text-gray-600 hover:text-gray-800">
                                    Informações Públicas
                                </Link>
                            </li>
                            <li>
                                <Link href="/sobre" className="text-gray-600 hover:text-gray-800">
                                    Sobre
                                </Link>
                            </li>
                            <li>
                                <Link href="/login" className="text-blue-600 hover:text-blue-800">
                                    Login
                                </Link>
                            </li>
                        </ul>
                    </nav>
                </div>
            </header>
            <main>
                {children}
            </main>
            <footer className="bg-white border-t mt-8">
                <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8">
                    <p className="text-center text-gray-500 text-sm">© 2025 SPCity. Todos os direitos reservados.</p>
                </div>
            </footer>
        </div>
    )
}

