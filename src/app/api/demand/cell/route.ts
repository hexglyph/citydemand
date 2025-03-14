import { type NextRequest, NextResponse } from "next/server"
import clientPromise from "@/lib/mongodb"

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url)
    const cellNumber = searchParams.get("cellNumber")
    const status = searchParams.get("status") // Add status parameter
    const showAll = searchParams.get("showAll") === "true" // Add showAll parameter

    if (!cellNumber) {
        return NextResponse.json({ error: "Número da célula é obrigatório" }, { status: 400 })
    }

    try {
        const client = await clientPromise
        const db = client.db("spcity")

        // Build query
        const query: any = { cellNumber: Number.parseInt(cellNumber) }

        // Add status filter if provided and not showing all
        if (status && !showAll) {
            query.status = status
        }

        // Buscar demandas da célula
        const demands = await db
            .collection("demands")
            .find(query)
            .sort({ createdAt: -1 })
            .project({
                _id: 1,
                title: 1,
                status: 1,
                createdAt: 1,
                updatedAt: 1,
                serviceOrderId: 1,
                priority: 1,
                category: 1,
            })
            .toArray()

        return NextResponse.json({
            demands: demands.map((demand) => ({
                ...demand,
                id: demand._id.toString(),
                _id: undefined,
            })),
        })
    } catch (error) {
        console.error("Erro ao buscar demandas da célula:", error)
        return NextResponse.json({ error: "Erro ao buscar demandas. Por favor, tente novamente." }, { status: 500 })
    }
}

