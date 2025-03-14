import type React from "react"
import { toast } from "react-toastify"
import { FaLayerGroup, FaFlag, FaMapMarkerAlt, FaChartBar, FaDownload } from "react-icons/fa"
import type { GridCell } from "@/models/GridCell"

interface MultiCellActionsProps {
    selectedCells: {
        cellNumber: number
        data: GridCell | null
    }[]
    onClose: () => void
}

const MultiCellActions: React.FC<MultiCellActionsProps> = ({ selectedCells, onClose }) => {
    const handleAction = (action: string) => {
        const cellNumbers = selectedCells.map((cell) => cell.cellNumber).join(", ")
        toast.info(`Ação "${action}" aplicada às células: ${cellNumbers}`)

        // Aqui você implementaria a lógica específica para cada ação

        onClose()
    }

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-[10000]">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold text-gray-800 flex items-center">
                        <FaLayerGroup className="mr-2" />
                        Ações em Múltiplas Células
                    </h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-6 w-6"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="mb-4">
                    <p className="text-gray-600">
                        {selectedCells.length} células selecionadas: {selectedCells.map((cell) => cell.cellNumber).join(", ")}
                    </p>
                </div>

                <div className="space-y-3">
                    <button
                        onClick={() => handleAction("Reivindicar Governança")}
                        className="w-full bg-green-600 text-white px-4 py-3 rounded flex items-center justify-between hover:bg-green-700 transition-colors"
                    >
                        <span className="flex items-center">
                            <FaFlag className="mr-2" />
                            Reivindicar Governança
                        </span>
                        <span className="text-sm bg-green-700 px-2 py-1 rounded">Grupo</span>
                    </button>

                    <button
                        onClick={() => handleAction("Comparar Dados")}
                        className="w-full bg-blue-600 text-white px-4 py-3 rounded flex items-center justify-between hover:bg-blue-700 transition-colors"
                    >
                        <span className="flex items-center">
                            <FaChartBar className="mr-2" />
                            Comparar Dados
                        </span>
                        <span className="text-sm bg-blue-700 px-2 py-1 rounded">Análise</span>
                    </button>

                    <button
                        onClick={() => handleAction("Exportar Dados")}
                        className="w-full bg-purple-600 text-white px-4 py-3 rounded flex items-center justify-between hover:bg-purple-700 transition-colors"
                    >
                        <span className="flex items-center">
                            <FaDownload className="mr-2" />
                            Exportar Dados
                        </span>
                        <span className="text-sm bg-purple-700 px-2 py-1 rounded">Dados</span>
                    </button>

                    <button
                        onClick={() => handleAction("Criar Rota")}
                        className="w-full bg-orange-600 text-white px-4 py-3 rounded flex items-center justify-between hover:bg-orange-700 transition-colors"
                    >
                        <span className="flex items-center">
                            <FaMapMarkerAlt className="mr-2" />
                            Criar Rota
                        </span>
                        <span className="text-sm bg-orange-700 px-2 py-1 rounded">Navegação</span>
                    </button>
                </div>

                <div className="mt-6 text-center">
                    <button onClick={onClose} className="text-gray-600 hover:text-gray-800">
                        Cancelar
                    </button>
                </div>
            </div>
        </div>
    )
}

export default MultiCellActions

