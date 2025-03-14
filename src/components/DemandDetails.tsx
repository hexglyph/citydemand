"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { toast } from "react-toastify"
import { FaArrowLeft, FaSpinner, FaExclamationTriangle, FaMapMarkerAlt, FaEdit } from "react-icons/fa"
import type { Demand, DemandUpdate } from "@/models/Demand"
import UpdateDemandStatus from "./UpdateDemandStatus"
import { useSession } from "next-auth/react"

interface DemandDetailsProps {
    demandId: string
}

interface ServiceOrder {
    id: string
    demandId: string
    serviceOrderId: string
    title: string
    department: string
    status: string
    priority: string
    createdAt: string
    updatedAt: string
    assignedTo: string | null
    updates: {
        timestamp: string
        status: string
        message: string
    }[]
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

export default function DemandDetails({ demandId }: DemandDetailsProps) {
    const router = useRouter()
    const { data: session } = useSession()
    const [demand, setDemand] = useState<Demand | null>(null)
    const [serviceOrders, setServiceOrders] = useState<ServiceOrder[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [showUpdateStatus, setShowUpdateStatus] = useState(false)

    useEffect(() => {
        fetchDemandDetails()
    }, []) // Removed demandId from dependencies

    const fetchDemandDetails = async () => {
        setIsLoading(true)
        setError(null)

        try {
            const response = await fetch(`/api/demand/${demandId}`)

            if (!response.ok) {
                throw new Error("Falha ao buscar detalhes da demanda")
            }

            const data = await response.json()
            setDemand(data.demand)
            setServiceOrders(data.serviceOrders)
        } catch (error) {
            console.error("Erro ao buscar detalhes da demanda:", error)
            setError("Não foi possível carregar os detalhes da demanda. Por favor, tente novamente.")
            toast.error("Erro ao carregar detalhes da demanda")
        } finally {
            setIsLoading(false)
        }
    }

    const handleStatusUpdated = () => {
        fetchDemandDetails()
        setShowUpdateStatus(false)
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

    // Verificar se o usuário tem permissão para atualizar o status
    const canUpdateStatus = () => {
        if (!session?.user) return false

        // Administradores sempre podem atualizar
        if (session.user.role === "admin") return true

        // Usuários com papel de administração pública podem atualizar
        if (session.user.publicAdminRole) return true

        // O criador da demanda pode atualizar em alguns casos
        if (demand?.userId === session.user.id) {
            // O criador só pode cancelar a demanda ou atualizar se estiver pendente
            return demand.status === "pendente" || demand.status === "análise"
        }

        return false
    }

    if (isLoading) {
        return (
            <div className="flex justify-center items-center py-12">
                <FaSpinner className="animate-spin text-blue-500 text-3xl" />
            </div>
        )
    }

    if (error) {
        return (
            <div className="bg-red-100 p-4 rounded-md flex items-center gap-2 text-red-800">
                <FaExclamationTriangle />
                <p>{error}</p>
            </div>
        )
    }

    if (!demand) {
        return (
            <div className="bg-yellow-100 p-4 rounded-md text-yellow-800">
                <p>Demanda não encontrada.</p>
            </div>
        )
    }

    return (
        <div className="bg-white rounded-lg shadow-lg p-6 max-w-4xl mx-auto">
            {showUpdateStatus ? (
                <UpdateDemandStatus
                    demandId={demandId}
                    currentStatus={demand.status}
                    onStatusUpdated={handleStatusUpdated}
                    onCancel={() => setShowUpdateStatus(false)}
                />
            ) : (
                <>
                    <div className="flex items-center mb-6">
                        <Button variant="outline" size="sm" className="mr-4" onClick={() => router.back()}>
                            <FaArrowLeft className="mr-2" /> Voltar
                        </Button>
                        <h1 className="text-2xl font-bold">{demand.title}</h1>

                        {canUpdateStatus() && (
                            <Button variant="outline" size="sm" className="ml-auto" onClick={() => setShowUpdateStatus(true)}>
                                <FaEdit className="mr-2" /> Atualizar Status
                            </Button>
                        )}
                    </div>

                    <div className="grid md:grid-cols-2 gap-6 mb-6">
                        <div>
                            <div className="mb-4">
                                <h2 className="text-lg font-semibold mb-2">Informações da Demanda</h2>
                                <div className="bg-gray-50 p-4 rounded-md">
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <p className="text-sm text-gray-500">Número da OS</p>
                                            <p className="font-medium">{demand.serviceOrderId}</p>
                                        </div>
                                        <div>
                                            <p className="text-sm text-gray-500">Status</p>
                                            <Badge className={`${statusColors[demand.status]} text-white`}>
                                                {getStatusLabel(demand.status)}
                                            </Badge>
                                        </div>
                                        <div>
                                            <p className="text-sm text-gray-500">Criado em</p>
                                            <p>{formatDate(demand.createdAt.toString())}</p>
                                        </div>
                                        <div>
                                            <p className="text-sm text-gray-500">Última atualização</p>
                                            <p>{formatDate(demand.updatedAt.toString())}</p>
                                        </div>
                                        <div>
                                            <p className="text-sm text-gray-500">Prioridade</p>
                                            <Badge className={priorityColors[demand.priority]}>
                                                {demand.priority.charAt(0).toUpperCase() + demand.priority.slice(1)}
                                            </Badge>
                                        </div>
                                        <div>
                                            <p className="text-sm text-gray-500">Categoria</p>
                                            <Badge variant="outline">{demand.category}</Badge>
                                        </div>
                                    </div>

                                    <div className="mt-3">
                                        <p className="text-sm text-gray-500">Localização</p>
                                        <p className="flex items-center">
                                            <FaMapMarkerAlt className="text-red-500 mr-1" />
                                            Bloco {demand.cellNumber}
                                            <span className="text-xs text-gray-500 ml-2">
                                                ({demand.location.latitude.toFixed(6)}, {demand.location.longitude.toFixed(6)})
                                            </span>
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <h2 className="text-lg font-semibold mb-2">Descrição</h2>
                                <div className="bg-gray-50 p-4 rounded-md">
                                    <p className="whitespace-pre-line">{demand.description}</p>
                                </div>
                            </div>
                        </div>

                        <div>
                            <div className="mb-4">
                                <h2 className="text-lg font-semibold mb-2">Análise da IA</h2>
                                <div className="bg-blue-50 p-4 rounded-md">
                                    <p className="whitespace-pre-line">{demand.analysis}</p>
                                </div>
                            </div>

                            <div>
                                <h2 className="text-lg font-semibold mb-2">Departamentos Responsáveis</h2>
                                <div className="bg-gray-50 p-4 rounded-md">
                                    {demand.targetDepartments.length > 0 ? (
                                        <ul className="list-disc pl-5 space-y-1">
                                            {demand.targetDepartments.map((dept, index) => (
                                                <li key={index}>{dept}</li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="text-gray-500">Nenhum departamento atribuído</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mb-6">
                        <h2 className="text-lg font-semibold mb-2">Ordens de Serviço</h2>
                        {serviceOrders.length > 0 ? (
                            <div className="space-y-3">
                                {serviceOrders.map((order) => (
                                    <div key={order.id} className="border rounded-md p-4">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <h3 className="font-medium">{order.department}</h3>
                                                <p className="text-sm text-gray-500">OS: {order.serviceOrderId}</p>
                                            </div>
                                            <Badge className={`${statusColors[order.status]} text-white`}>
                                                {getStatusLabel(order.status)}
                                            </Badge>
                                        </div>

                                        <div className="mt-3">
                                            <h4 className="text-sm font-medium">Atualizações:</h4>
                                            <div className="mt-2 space-y-2">
                                                {order.updates.map((update, index) => (
                                                    <div key={index} className="bg-gray-50 p-2 rounded text-sm">
                                                        <div className="flex justify-between">
                                                            <Badge variant="outline" className="mb-1">
                                                                {getStatusLabel(update.status)}
                                                            </Badge>
                                                            <span className="text-gray-500 text-xs">{formatDate(update.timestamp)}</span>
                                                        </div>
                                                        <p>{update.message}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="bg-gray-50 p-4 rounded-md text-gray-500 text-center">
                                <p>Nenhuma ordem de serviço encontrada</p>
                            </div>
                        )}
                    </div>

                    <div>
                        <h2 className="text-lg font-semibold mb-2">Histórico de Atualizações</h2>
                        <div className="border rounded-md p-4">
                            <div className="space-y-3">
                                {demand.updates.map((update: DemandUpdate, index) => (
                                    <div key={index} className="bg-gray-50 p-3 rounded">
                                        <div className="flex justify-between items-start">
                                            <Badge className={`${statusColors[update.status]} text-white mb-2`}>
                                                {getStatusLabel(update.status)}
                                            </Badge>
                                            <span className="text-gray-500 text-sm">{formatDate(update.timestamp.toString())}</span>
                                        </div>
                                        <p>{update.message}</p>
                                        {update.userName && <p className="text-sm text-gray-500 mt-1">Por: {update.userName}</p>}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    )
}

