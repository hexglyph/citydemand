import Link from "next/link"

export default function PublicHomePage() {
    return (
        <div className="container mx-auto px-4 py-8">
            <h1 className="text-4xl font-bold mb-6">Bem-vindo ao SPCity</h1>
            <p className="text-xl mb-8">Explore São Paulo e interaja com sua comunidade.</p>

            <div className="grid md:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h2 className="text-2xl font-semibold mb-4">Mapa Interativo</h2>
                    <p className="mb-4">Explore o mapa de São Paulo, veja territórios e interaja com a cidade.</p>
                    <Link href="/sp" className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition-colors">
                        Acessar o Mapa
                    </Link>
                </div>

                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h2 className="text-2xl font-semibold mb-4">Recursos Públicos</h2>
                    <p className="mb-4">Acesse informações e serviços públicos sem necessidade de login:</p>
                    <ul className="list-disc list-inside mb-4">
                        <li>Consultar anúncios públicos</li>
                        <li>Reportar problemas anonimamente</li>
                        <li>Verificar eventos da cidade</li>
                    </ul>
                    <Link href="/informacoes-publicas" className="text-blue-500 hover:underline">
                        Mais Informações
                    </Link>
                </div>
            </div>

            <div className="mt-8 bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-2xl font-semibold mb-4">Sobre o SPCity</h2>
                <p className="mb-4">
                    SPCity é uma plataforma inovadora que visa melhorar a interação entre os cidadãos e a administração pública de
                    São Paulo. Através de gamificação e tecnologia de ponta, buscamos incentivar a participação cívica e tornar a
                    gestão da cidade mais eficiente e transparente.
                </p>
                <Link href="/sobre" className="text-blue-500 hover:underline">
                    Saiba Mais
                </Link>
            </div>
        </div>
    )
}

