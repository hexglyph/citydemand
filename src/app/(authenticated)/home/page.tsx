import { redirect } from "next/navigation"
import { getServerSession } from "next-auth/next"
import authOptions from "@/app/api/auth/[...nextauth]/options"

export default async function AuthenticatedPage() {
    const session = await getServerSession(authOptions)

    if (!session) {
        redirect("/")
    }

    return (
        <div className="container mx-auto px-4 py-8">
            <h1 className="text-3xl font-bold mb-6">Seu Perfil SPCity</h1>
            {session?.user && (
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h2 className="text-2xl font-semibold mb-4">Bem-vindo, {session.user.name}!</h2>
                    <div className="grid md:grid-cols-2 gap-4">
                        <div>
                            <p className="font-semibold">Email:</p>
                            <p>{session.user.email}</p>
                        </div>
                        <div>
                            <p className="font-semibold">Membro desde:</p>
                            <p>{session.user.createdAt ? new Date(session.user.createdAt).toLocaleDateString() : "N/A"}</p>
                        </div>
                        <div>
                            <p className="font-semibold">Territórios governados:</p>
                            <p>{session.user.territoriesCount || 0}</p>
                        </div>
                        <div>
                            <p className="font-semibold">Pontuação de reputação:</p>
                            <p>{session.user.reputationScore || "N/A"}</p>
                        </div>
                    </div>
                </div>
            )}
            <div className="mt-8">
                <h3 className="text-2xl font-semibold mb-4">Atividade Recente</h3>
                <p className="text-gray-600">Suas atividades recentes serão exibidas aqui.</p>
            </div>
        </div>
    )
}

