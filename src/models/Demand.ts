import type { ObjectId } from "mongodb"

export interface Demand {
    _id?: ObjectId
    id?: string
    title: string
    description: string
    cellNumber: number
    userId: string
    userName: string
    createdAt: Date
    updatedAt: Date
    status: DemandStatus
    serviceOrderId: string
    location: {
        latitude: number
        longitude: number
    }
    analysis: string
    targetDepartments: string[]
    category: string
    priority: "baixa" | "média" | "alta" | "crítica"
    updates: DemandUpdate[]
}

export type DemandStatus = "pendente" | "análise" | "encaminhada" | "em_andamento" | "concluída" | "cancelada"

export interface DemandUpdate {
    timestamp: Date
    status: DemandStatus
    message: string
    departmentId?: string
    departmentName?: string
    userId?: string
    userName?: string
}

export interface DemandSummary {
    id: string
    title: string
    status: DemandStatus
    createdAt: Date
    updatedAt: Date
    serviceOrderId: string
}

