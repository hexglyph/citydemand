import { type NextRequest, NextResponse } from "next/server"
import clientPromise from "@/lib/mongodb"
import { getServerSession } from "next-auth/next"
import authOptions from "@/app/api/auth/[...nextauth]/options"
import { ObjectId } from "mongodb"
import type { DemandStatus } from "@/models/Demand"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
        return NextResponse.json({ error: "Não autorizado" }, { status: 401 })
    }

    const id = params.id

    if (!id || !ObjectId.isValid(id)) {
        return NextResponse.json({ error: "ID de demanda inválido" }, { status: 400 })
    }

    try {
        const { status, message } = await request.json()

        if (!status || !message) {
            return NextResponse.json({ error: "Status e mensagem são obrigatórios" }, { status: 400 })
        }

        const client = await clientPromise
        const db = client.db("spcity")

        // Verificar se a demanda existe
        const demand = await db.collection("demands").findOne({ _id: new ObjectId(id) })

        if (!demand) {
            return NextResponse.json({ error: "Demanda não encontrada" }, { status: 404 })
        }

        // Atualizar a demanda
        const updateResult = await db.collection("demands").updateOne(
            { _id: new ObjectId(id) },
            {
                $set: {
                    status: status as DemandStatus,
                    updatedAt: new Date(),
                },
                $push: {
                    updates: {
                        timestamp: new Date(),
                        status: status as DemandStatus,
                        message,
                        userId: session.user.id,
                        userName: session.user.name,
                    },
                },
            },
        )

        if (updateResult.modifiedCount === 0) {
            return NextResponse.json({ error: "Não foi possível atualizar a demanda" }, { status: 500 })
        }

        // Atualizar as ordens de serviço relacionadas
        await db.collection("serviceOrders").updateMany(
            { demandId: new ObjectId(id) },
            {
                $set: {
                    status: status as DemandStatus,
                    updatedAt: new Date(),
                },
                $push: {
                    updates: {
                        timestamp: new Date(),
                        status: status as DemandStatus,
                        message,
                    },
                },
            },
        )

        // Atualizar a célula
        const cellNumber = demand.cellNumber
        await db.collection("gridcells").updateOne(
            {
                cellNumber,
                "demands.demandId": new ObjectId(id),
            },
            {
                $set: {
                    "demands.$.status": status,
                    lastUpdated: new Date(),
                },
            },
        )

        return NextResponse.json({
            success: true,
            message: "Demanda atualizada com sucesso",
        })
    } catch (error) {
        console.error("Erro ao atualizar demanda:", error)
        return NextResponse.json({ error: "Erro ao atualizar demanda. Por favor, tente novamente." }, { status: 500 })
    }
}

