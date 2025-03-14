import { type NextRequest, NextResponse } from "next/server"
import clientPromise from "@/lib/mongodb"
import { getServerSession } from "next-auth/next"
import authOptions from "@/app/api/auth/[...nextauth]/options"
import { ObjectId } from "mongodb"
import type { DemandStatus } from "@/models/Demand"
import type { DemandUpdate } from "@/models/Demand"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
        return NextResponse.json({ error: "Não autorizado" }, { status: 401 })
    }

    try {
        const { status, message } = await request.json()
        const id = params.id

        // Validações básicas
        if (!status || !message) {
            return NextResponse.json({ error: "Status e mensagem são obrigatórios" }, { status: 400 })
        }

        const client = await clientPromise
        const db = client.db("spcity")

        // Buscar a demanda atual
        const demand = await db.collection("demands").findOne({ _id: new ObjectId(id) })

        if (!demand) {
            return NextResponse.json({ error: "Demanda não encontrada" }, { status: 404 })
        }

        // Criar a atualização
        const update: DemandUpdate = {
            timestamp: new Date(),
            status: status as DemandStatus,
            message,
            userId: session.user.id,
            userName: session.user.name || "Usuário Anônimo",
        }

        // Atualizar a demanda
        await db.collection("demands").updateOne(
            { _id: new ObjectId(id) },
            {
                $set: {
                    status,
                    updatedAt: new Date(),
                },
                $push: {
                    updates: update,
                },
            },
        )

        // Atualizar a entrada da demanda na célula
        await db.collection("gridcells").updateOne(
            {
                cellNumber: demand.cellNumber,
                "demands.demandId": new ObjectId(id),
            },
            {
                $set: {
                    "demands.$.status": status,
                    lastUpdated: new Date(),
                },
            },
        )

        // Atualizar ordens de serviço relacionadas, se necessário
        if (status === "concluída" || status === "cancelada") {
            await db.collection("serviceOrders").updateMany(
                { demandId: new ObjectId(id), status: { $nin: ["concluída", "cancelada"] } },
                {
                    $set: {
                        status,
                        updatedAt: new Date(),
                    },
                    $push: {
                        updates: {
                            timestamp: new Date(),
                            status: status as DemandStatus,
                            message: `Ordem de serviço ${status === "concluída" ? "concluída" : "cancelada"} automaticamente.`,
                        },
                    },
                },
            )
        }

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error("Erro ao atualizar demanda:", error)
        return NextResponse.json({ error: "Erro ao atualizar a demanda. Por favor, tente novamente." }, { status: 500 })
    }
}

