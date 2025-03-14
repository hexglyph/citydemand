"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { toast } from "react-toastify"
import { FaPlus, FaSpinner, FaExclamationTriangle } from "react-icons/fa"
import type { GridCell } from "@/models/GridCell"
import DemandForm from "./DemandForm"
import type { DemandSummary } from "@/models/Demand"
import Link from "next/link"

interface CellDemandsProps {
    cellData: GridCell
}

const statusColors = {
    pendente: "bg-yellow-500",
    análise: "bg-blue-500",
    encaminhada: "bg-purple-500",
    em_andamento: "bg-orange-500",
    concluída: "bg-green-500",
    cancelada: "bg-gray-500",
}

const priorityColors = {
    baixa: "bg-blue-100 text-blue-800",
    média: "bg-yellow-100 text-yellow-800",
    alta: "bg-orange-100 text-orange-800",
    crítica: "bg-red-100 text-red-800",
}

export default function CellDemands({ cellData }: CellDemandsProps) {
    const [demands, setDemands] = useState<DemandSummary[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [showDemandForm, setShowDemandForm] = useState(false)
    const [showAllDemands, setShowAllDemands] = useState(false)
    const [activeFilter, setActiveFilter] = useState<string | null>(null)

    useEffect(() => {
        fetchDemands()
    }, [showAllDemands, activeFilter])

    const fetchDemands = async () => {
        setIsLoading(true)
        setError(null)

        try {
            // Build query parameters
            const params = new URLSearchParams()
            params.append("cellNumber", cellData.cellNumber.toString())

            if (showAllDemands) {
                params.append("showAll", "true")
            } else if (activeFilter) {
                params.append("status", activeFilter)
            }

            const response = await fetch(`/api/demand/cell?${params.toString()}`)

            if (!response.ok) {
                throw new Error("Falha ao buscar demandas")
            }

            const data = await response.json()
            setDemands(data.demands)
        } catch (error) {
            console.error("Erro ao buscar demandas:", error)
            setError("Não foi possível carregar as demandas. Por favor, tente novamente.")
            toast.error("Erro ao carregar demandas")
        } finally {
            setIsLoading(false)
        }
    }

    const handleDemandCreated = (demandId: string) => {
        fetchDemands()
        setShowDemandForm(false)
    }

    const formatDate = (dateString: string) => {
        const date = new Date(dateString)
        return new Intl.DateTimeFormat("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        }).format(date)
    }

    const getStatusLabel = (status: string) => {
        const statusMap: Record<string, string> = {
            pendente: "Pendente",
            análise: "Em Análise",
            encaminhada: "Encaminhada",
            em_andamento: "Em Andamento",
            concluída: "Concluída",
            cancelada: "Cancelada",
        }

        return statusMap[status] || status
    }

    return (
        <div className="bg-gray-700 p-4 rounded-lg">
            <div className="flex flex-col justify-between items-center mb-4">
                <h3 className="text-xl font-semibold text-white">Demandas do Bloco</h3>
                <Button
                    onClick={() => setShowDemandForm(true)}
                    className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2"
                >
                    <FaPlus />
                    Nova Demanda
                </Button>
            </div>

            {/* Add filter controls */}
            <div className="flex flex-wrap gap-2 mb-4">
                <Badge
                    className={`cursor-pointer ${!activeFilter && !showAllDemands ? "bg-blue-600" : "bg-gray-600"}`}
                    onClick={() => {
                        setActiveFilter(null)
                        setShowAllDemands(false)
                    }}
                >
                    Ativas
                </Badge>
                <Badge
                    className={`cursor-pointer ${showAllDemands ? "bg-blue-600" : "bg-gray-600"}`}
                    onClick={() => {
                        setShowAllDemands(true)
                        setActiveFilter(null)
                    }}
                >
                    Todas
                </Badge>
                <Badge
                    className={`cursor-pointer ${activeFilter === "pendente" ? "bg-yellow-500" : "bg-gray-600"}`}
                    onClick={() => {
                        setActiveFilter("pendente")
                        setShowAllDemands(false)
                    }}
                >
                    Pendentes
                </Badge>
                <Badge
                    className={`cursor-pointer ${activeFilter === "em_andamento" ? "bg-orange-500" : "bg-gray-600"}`}
                    onClick={() => {
                        setActiveFilter("em_andamento")
                        setShowAllDemands(false)
                    }}
                >
                    Em Andamento
                </Badge>
                <Badge
                    className={`cursor-pointer ${activeFilter === "concluída" ? "bg-green-500" : "bg-gray-600"}`}
                    onClick={() => {
                        setActiveFilter("concluída")
                        setShowAllDemands(false)
                    }}
                >
                    Concluídas
                </Badge>
            </div>

            {showDemandForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-[10000]">
                    <DemandForm
                        cellData={cellData}
                        onClose={() => setShowDemandForm(false)}
                        onDemandCreated={handleDemandCreated}
                    />
                </div>
            )}

            {isLoading ? (
                <div className="flex justify-center items-center py-8">
                    <FaSpinner className="animate-spin text-white text-2xl" />
                </div>
            ) : error ? (
                <div className="bg-red-900/30 p-4 rounded-md flex items-center gap-2 text-white">
                    <FaExclamationTriangle />
                    <p>{error}</p>
                </div>
            ) : demands.length === 0 ? (
                <div className="bg-gray-800 p-4 rounded-md text-gray-300 text-center">
                    <p>Nenhuma demanda registrada para este bloco.</p>
                    <p className="mt-2 text-sm">Seja o primeiro a reportar um problema ou sugestão!</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {demands.map((demand) => (
                        <div key={demand.id} className="bg-gray-800 p-3 rounded-md">
                            <div className="flex justify-between items-start">
                                <h4 className="font-medium text-white">{demand.title}</h4>
                                <Badge className={`${statusColors[demand.status as keyof typeof statusColors]} text-white`}>
                                    {getStatusLabel(demand.status)}
                                </Badge>
                            </div>

                            <div className="mt-2 flex flex-wrap gap-2 text-sm">
                                <span className="text-gray-400">OS: {demand.serviceOrderId}</span>
                                <span className="text-gray-400">•</span>
                                <span className="text-gray-400">{formatDate(demand.createdAt.toString())}</span>

                                {demand.priority && (
                                    <>
                                        <span className="text-gray-400">•</span>
                                        <Badge className={priorityColors[demand.priority as keyof typeof priorityColors]}>
                                            {demand.priority.charAt(0).toUpperCase() + demand.priority.slice(1)}
                                        </Badge>
                                    </>
                                )}

                                {demand.category && (
                                    <>
                                        <span className="text-gray-400">•</span>
                                        <Badge variant="outline" className="text-gray-300 border-gray-600">
                                            {demand.category}
                                        </Badge>
                                    </>
                                )}
                            </div>

                            <div className="mt-3">
                                <Link href={`/demand/${demand.id}`} className="text-blue-400 hover:text-blue-300 text-sm">
                                    Ver detalhes
                                </Link>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

