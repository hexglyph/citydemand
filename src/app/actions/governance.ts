"use server"

import { getServerSession } from "next-auth/next"
import authOptions from "../api/auth/[...nextauth]/options"
import clientPromise from "@/lib/mongodb"
import { ObjectId } from "mongodb"
import { revalidatePath } from "next/cache"

interface Position {
    latitude: number
    longitude: number
}

interface GovernanceData {
    governorId: string;
    governorName: string; // Sempre string com a Opção 2
    claimedAt: Date;
    expiresAt: Date;
}

interface ClaimGovernanceResult {
    success: boolean;
    message: string;
    governance?: GovernanceData;
}

export async function claimGovernance(cellId: string, position: Position): Promise<ClaimGovernanceResult> {
    console.log("Attempting to claim governance:", { cellId, position }) // Debug log

    const session = await getServerSession(authOptions)

    if (!session?.user) {
        console.log("No session found") // Debug log
        return { success: false, message: "Você precisa estar logado para reivindicar governança." }
    }

    try {
        const client = await clientPromise
        const db = client.db("spcity")
        const collection = db.collection("gridcells")

        // Find the cell
        const cell = await collection.findOne({
            _id: new ObjectId(cellId),
        })

        if (!cell) {
            console.log("Cell not found:", cellId) // Debug log
            return { success: false, message: "Bloco não encontrado." }
        }

        console.log("Found cell:", {
            cellNumber: cell.cellNumber,
            coordinates: cell.coordinates,
            position: position,
        }) // Debug log

        // Check if cell has an active governor
        const now = new Date()
        if (cell.governance && new Date(cell.governance.expiresAt) > now) {
            console.log("Cell has active governor:", cell.governance) // Debug log
            return { success: false, message: "Este bloco já possui um governante ativo." }
        }

        // Check if player is within cell boundaries
        const isWithinBounds =
            position.latitude >= cell.coordinates.latRange[0] &&
            position.latitude <= cell.coordinates.latRange[1] &&
            position.longitude >= cell.coordinates.lngRange[0] &&
            position.longitude <= cell.coordinates.lngRange[1]

        console.log("Position check:", {
            isWithinBounds,
            cellBounds: cell.coordinates,
            playerPosition: position,
        }) // Debug log

        if (!isWithinBounds) {
            return { success: false, message: "Você precisa estar dentro do bloco para reivindicar governança." }
        }

        // Set governance data
        const governanceData = {
            governorId: session.user.id ?? "",
            governorName: session.user.name ?? "",
            claimedAt: now,
            expiresAt: new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000), // 15 days from now
        }

        // Update the cell
        const updateResult = await collection.updateOne(
            { _id: new ObjectId(cellId) },
            {
                $set: {
                    governance: governanceData,
                    lastUpdated: now,
                },
            },
        )

        console.log("Update result:", updateResult) // Debug log

        if (updateResult.modifiedCount === 0) {
            console.log("No document was modified") // Debug log
            return { success: false, message: "Erro ao atualizar a governança do bloco." }
        }

        revalidatePath("/") // Revalidate the page to show updated data

        return {
            success: true,
            message: "Governança reivindicada com sucesso!",
            governance: governanceData,
        }
    } catch (error) {
        console.error("Error claiming governance:", error)
        // Log detailed error information
        if (error instanceof Error) {
            console.error({
                name: error.name,
                message: error.message,
                stack: error.stack,
                cellId,
                position,
                userId: session?.user?.id,
            })
        }
        return { success: false, message: "Erro ao reivindicar governança. Por favor, tente novamente." }
    }
}

export async function clearExpiredGovernance(cellId: string) {
    console.log("Attempting to clear expired governance:", cellId) // Debug log

    try {
        const client = await clientPromise
        const db = client.db("spcity")
        const collection = db.collection("gridcells")

        const now = new Date()

        const result = await collection.updateOne(
            {
                _id: new ObjectId(cellId),
                $or: [{ "governance.expiresAt": { $lte: now } }, { governance: { $exists: false } }],
            },
            {
                $unset: { governance: "" },
                $set: { lastUpdated: now },
            },
        )

        console.log("Clear governance result:", result) // Debug log

        if (result.modifiedCount > 0) {
            revalidatePath("/") // Revalidate the page to show updated data
            return { success: true, message: "Dados de governança expirados foram limpos." }
        } else {
            return { success: false, message: "Nenhuma alteração necessária nos dados de governança." }
        }
    } catch (error) {
        console.error("Error clearing expired governance:", error)
        if (error instanceof Error) {
            console.error({
                name: error.name,
                message: error.message,
                stack: error.stack,
                cellId,
            })
        }
        return { success: false, message: "Erro ao limpar dados de governança expirados." }
    }
}

