"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "react-toastify"
import { FaSpinner } from "react-icons/fa"
import type { DemandStatus } from "@/models/Demand"

interface UpdateDemandStatusProps {
    demandId: string
    currentStatus: DemandStatus
    onStatusUpdated: () => void
    onCancel: () => void
}

export default function UpdateDemandStatus({
    demandId,
    currentStatus,
    onStatusUpdated,
    onCancel,
}: UpdateDemandStatusProps) {
    const [status, setStatus] = useState<DemandStatus>(currentStatus)
    const [message, setMessage] = useState("")
    const [isSubmitting, setIsSubmitting] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!message.trim()) {
            toast.error("Por favor, forneça uma mensagem de atualização")
            return
        }

        setIsSubmitting(true)

        try {
            const response = await fetch(`/api/demand/${demandId}/update`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    status,
                    message,
                }),
            })

            if (!response.ok) {
                throw new Error("Falha ao atualizar status da demanda")
            }

            toast.success("Status da demanda atualizado com sucesso!")
            onStatusUpdated()
        } catch (error) {
            console.error("Erro ao atualizar status:", error)
            toast.error("Erro ao atualizar status. Por favor, tente novamente.")
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div className="bg-white rounded-lg shadow-lg p-6 max-w-md w-full">
            <h2 className="text-xl font-bold mb-4">Atualizar Status da Demanda</h2>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Novo Status</label>
                    <Select value={status} onValueChange={(value) => setStatus(value as DemandStatus)} disabled={isSubmitting}>
                        <SelectTrigger>
                            <SelectValue placeholder="Selecione o novo status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="pendente">Pendente</SelectItem>
                            <SelectItem value="análise">Em Análise</SelectItem>
                            <SelectItem value="encaminhada">Encaminhada</SelectItem>
                            <SelectItem value="em_andamento">Em Andamento</SelectItem>
                            <SelectItem value="concluída">Concluída</SelectItem>
                            <SelectItem value="cancelada">Cancelada</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mensagem de Atualização</label>
                    <Textarea
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Descreva o motivo da atualização ou forneça detalhes adicionais"
                        rows={4}
                        disabled={isSubmitting}
                        required
                        className="resize-none"
                    />
                </div>

                <div className="flex justify-end space-x-3 pt-2">
                    <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
                        Cancelar
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? (
                            <>
                                <FaSpinner className="animate-spin mr-2" />
                                Atualizando...
                            </>
                        ) : (
                            "Atualizar Status"
                        )}
                    </Button>
                </div>
            </form>
        </div>
    )
}

