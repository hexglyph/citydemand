import { type NextRequest, NextResponse } from "next/server"
import clientPromise from "@/lib/mongodb"
import { getServerSession } from "next-auth/next"
import authOptions from "@/app/api/auth/[...nextauth]/options"
import type { Demand } from "@/models/Demand"

// Função para gerar um ID de ordem de serviço
function generateServiceOrderId() {
    const timestamp = new Date().getTime().toString(36).toUpperCase()
    const random = Math.random().toString(36).substring(2, 8).toUpperCase()
    return `OS-${timestamp.slice(-6)}${random.slice(0, 4)}`
}

export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions)

        // Log session information for debugging
        console.log("Session in demand/create:", session?.user ? "User authenticated" : "No user in session")

        if (!session?.user) {
            return NextResponse.json(
                {
                    error: "Não autorizado",
                    details: "Sessão de usuário não encontrada",
                },
                { status: 401 },
            )
        }

        const { title, description, cellNumber, location, analysis, targetDepartments, category, priority } =
            await request.json()

        // Validações básicas
        if (!title || !description || !cellNumber) {
            return NextResponse.json({ error: "Título, descrição e número do bloco são obrigatórios" }, { status: 400 })
        }

        const client = await clientPromise
        const db = client.db("spcity")

        // Gerar ID da ordem de serviço
        const serviceOrderId = generateServiceOrderId()

        // Criar a demanda
        const demand: Demand = {
            title,
            description,
            cellNumber,
            userId: session.user.id!,
            userName: session.user.name || "Usuário Anônimo",
            createdAt: new Date(),
            updatedAt: new Date(),
            status: "análise",
            serviceOrderId,
            location,
            analysis,
            targetDepartments: targetDepartments || [],
            category: category || "Não classificado",
            priority: priority || "média",
            updates: [
                {
                    timestamp: new Date(),
                    status: "análise",
                    message: "Demanda registrada e em análise pelo sistema.",
                    userId: session.user.id,
                    userName: session.user.name || "Usuário Anônimo",
                },
            ],
        }

        const result = await db.collection("demands").insertOne(demand)

        // Atualizar a célula com a informação da demanda
        await db.collection("gridcells").updateOne(
            { cellNumber: cellNumber },
            {
                $push: {
                    demands: {
                        demandId: result.insertedId,
                        serviceOrderId,
                        title,
                        status: "análise",
                        createdAt: new Date(),
                    },
                },
                $set: { lastUpdated: new Date() },
            },
        )

        // Criar ordens de serviço para cada departamento
        for (const department of targetDepartments) {
            await db.collection("serviceOrders").insertOne({
                demandId: result.insertedId,
                serviceOrderId,
                title,
                description,
                cellNumber,
                department,
                status: "pendente",
                priority,
                createdAt: new Date(),
                updatedAt: new Date(),
                assignedTo: null,
                updates: [
                    {
                        timestamp: new Date(),
                        status: "pendente",
                        message: `Ordem de serviço criada e encaminhada para ${department}.`,
                    },
                ],
            })
        }

        // Atualizar o status da demanda para "encaminhada"
        await db.collection("demands").updateOne(
            { _id: result.insertedId },
            {
                $set: {
                    status: "encaminhada",
                    updatedAt: new Date(),
                },
                $push: {
                    updates: {
                        timestamp: new Date(),
                        status: "encaminhada",
                        message: `Demanda encaminhada para: ${targetDepartments.join(", ")}`,
                    },
                },
            },
        )

        return NextResponse.json({
            id: result.insertedId.toString(),
            serviceOrderId,
        })
    } catch (error) {
        console.error("Erro ao criar demanda:", error)
        return NextResponse.json(
            {
                error: "Erro ao processar a demanda. Por favor, tente novamente.",
                details: error instanceof Error ? error.message : "Erro desconhecido",
            },
            { status: 500 },
        )
    }
}

