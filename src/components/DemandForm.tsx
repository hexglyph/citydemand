"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "react-toastify"
import { FaPaperPlane, FaSpinner } from "react-icons/fa"
import type { GridCell } from "@/models/GridCell"

interface DemandFormProps {
    cellData: GridCell
    onClose: () => void
    onDemandCreated?: (demandId: string) => void
}

export default function DemandForm({ cellData, onClose, onDemandCreated }: DemandFormProps) {
    const { data: session, status } = useSession()
    const [description, setDescription] = useState("")
    const [title, setTitle] = useState("")
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [aiAnalysis, setAiAnalysis] = useState<string | null>(null)
    const [showAnalysis, setShowAnalysis] = useState(false)
    const [createdDemandId, setCreatedDemandId] = useState<string | null>(null)
    const [analysisData, setAnalysisData] = useState<any>(null)

    // Check if user is authenticated
    useEffect(() => {
        if (status === "unauthenticated") {
            toast.error("Você precisa estar logado para criar uma demanda")
            onClose()
        }
    }, [status, onClose])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (status !== "authenticated") {
            toast.error("Você precisa estar logado para criar uma demanda")
            return
        }

        if (!description.trim()) {
            toast.error("Por favor, descreva sua demanda")
            return
        }

        if (!title.trim()) {
            toast.error("Por favor, forneça um título para sua demanda")
            return
        }

        setIsSubmitting(true)
        setShowAnalysis(false)

        try {
            // Primeiro, analisar a demanda com IA
            const analysisResponse = await fetch("/api/demand/analyze", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    description,
                    cellNumber: cellData.cellNumber,
                    location: {
                        latitude: (cellData.coordinates.latRange[0] + cellData.coordinates.latRange[1]) / 2,
                        longitude: (cellData.coordinates.lngRange[0] + cellData.coordinates.lngRange[1]) / 2,
                    },
                }),
                credentials: "include", // Include credentials (cookies) with the request
            })

            if (!analysisResponse.ok) {
                const errorData = await analysisResponse.json().catch(() => ({}))
                throw new Error(errorData.error || "Falha ao analisar a demanda")
            }

            const analysisResult = await analysisResponse.json()
            setAnalysisData(analysisResult)
            setAiAnalysis(analysisResult.analysis)
            setShowAnalysis(true)
        } catch (error) {
            console.error("Erro ao analisar demanda:", error)
            toast.error(error instanceof Error ? error.message : "Erro ao analisar demanda. Por favor, tente novamente.")
            setIsSubmitting(false)
        }
    }

    const handleConfirm = async () => {
        if (status !== "authenticated") {
            toast.error("Você precisa estar logado para criar uma demanda")
            return
        }

        setIsSubmitting(true)

        try {
            // Criar a demanda após a confirmação da análise
            const response = await fetch("/api/demand/create", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    title,
                    description,
                    cellNumber: cellData.cellNumber,
                    userId: session?.user?.id,
                    userName: session?.user?.name,
                    location: {
                        latitude: (cellData.coordinates.latRange[0] + cellData.coordinates.latRange[1]) / 2,
                        longitude: (cellData.coordinates.lngRange[0] + cellData.coordinates.lngRange[1]) / 2,
                    },
                    analysis: analysisData.analysis,
                    targetDepartments: analysisData.targetDepartments,
                    category: analysisData.category,
                    priority: analysisData.priority,
                }),
                credentials: "include", // Include credentials (cookies) with the request
            })

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}))
                throw new Error(errorData.error || "Falha ao criar a demanda")
            }

            const data = await response.json()
            setCreatedDemandId(data.id)
            toast.success("Demanda criada com sucesso! Código: " + data.serviceOrderId)

            if (onDemandCreated) {
                onDemandCreated(data.id)
            }

            onClose()
        } catch (error) {
            console.error("Erro ao submeter demanda:", error)
            toast.error(error instanceof Error ? error.message : "Erro ao submeter demanda. Por favor, tente novamente.")
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div className="bg-white rounded-lg shadow-lg p-6 max-w-2xl w-full">
            <h2 className="text-2xl font-bold mb-4">Nova Demanda para o Bloco {cellData.cellNumber}</h2>
            <p className="text-gray-600 mb-6">
                Descreva o problema ou sugestão para este local. Nossa IA irá analisar e encaminhar para o órgão responsável.
            </p>

            {status === "loading" ? (
                <div className="flex justify-center items-center py-8">
                    <FaSpinner className="animate-spin text-2xl text-blue-500" />
                    <span className="ml-2">Carregando sessão...</span>
                </div>
            ) : !showAnalysis ? (
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <Label htmlFor="title">Título da Demanda</Label>
                        <Input
                            id="title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Ex: Buraco na calçada, Falta de iluminação"
                            disabled={isSubmitting}
                            required
                        />
                    </div>

                    <div>
                        <Label htmlFor="description">Descrição Detalhada</Label>
                        <Textarea
                            id="description"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Descreva o problema em detalhes. Quanto mais informações, melhor poderemos ajudar."
                            rows={6}
                            disabled={isSubmitting}
                            required
                            className="resize-none"
                        />
                    </div>

                    <div className="flex justify-end space-x-3 pt-2">
                        <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                            Cancelar
                        </Button>
                        <Button type="submit" disabled={isSubmitting} className="flex items-center gap-2">
                            {isSubmitting ? (
                                <>
                                    <FaSpinner className="animate-spin" />
                                    Analisando...
                                </>
                            ) : (
                                <>
                                    <FaPaperPlane />
                                    Enviar Demanda
                                </>
                            )}
                        </Button>
                    </div>
                </form>
            ) : (
                <div className="space-y-4">
                    <div className="border rounded-lg p-4 bg-blue-50">
                        <h3 className="font-semibold text-lg mb-2">Análise da IA</h3>
                        <p className="whitespace-pre-line">{aiAnalysis}</p>
                    </div>

                    <div className="flex justify-end space-x-3 pt-2">
                        <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                            Cancelar
                        </Button>
                        <Button onClick={handleConfirm} disabled={isSubmitting} className="flex items-center gap-2">
                            {isSubmitting ? (
                                <>
                                    <FaSpinner className="animate-spin" />
                                    Processando...
                                </>
                            ) : (
                                "Confirmar e Enviar"
                            )}
                        </Button>
                    </div>
                </div>
            )}
        </div>
    )
}

