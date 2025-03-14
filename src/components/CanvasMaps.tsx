"use client"

import type React from "react"

import { useEffect, useRef, useState, useCallback } from "react"
import { useSession } from "next-auth/react"
import { toast } from "react-toastify"
import { saoPauloBoundary } from "../data/pilotoBoundary"
import CellMenu from "./CellMenu"
import SearchBar from "./SearchBar"
import { FaLocationArrow, FaLayerGroup, FaEye, FaEyeSlash } from "react-icons/fa"
import type { GridCell } from "@/models/GridCell"
import * as turf from "@turf/turf"
import MultiCellActions from "@/components/MultiCellActions" // Import MultiCellActions component

// Constantes
const SAO_PAULO_CENTER = { lat: -23.555153873167974, lng: -46.51717973826744 }
const INITIAL_ZOOM = 14
const MAX_ZOOM = 22
const MIN_ZOOM = 10
const GRID_SIZE = 5 // metros
const GRID_SIZE_DEGREES = GRID_SIZE / 111000 // Conversão aproximada de metros para graus

interface CanvasMapProps {
    width: number
    height: number
}

interface ViewportState {
    center: { lat: number; lng: number }
    zoom: number
    isDragging: boolean
    dragStart: { x: number; y: number } | null
    dragOffset: { x: number; y: number }
}

interface SelectedCellInfo {
    cellNumber: number
    data: GridCell | null
}

const CanvasMap: React.FC<CanvasMapProps> = ({ width, height }) => {
    const { data: session } = useSession()
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null)
    const [viewport, setViewport] = useState<ViewportState>({
        center: SAO_PAULO_CENTER,
        zoom: INITIAL_ZOOM,
        isDragging: false,
        dragStart: null,
        dragOffset: { x: 0, y: 0 },
    })
    const [showGrid, setShowGrid] = useState(true)
    const [selectedCell, setSelectedCell] = useState<GridCell | null>(null)
    const [governedCells, setGovernedCells] = useState<number[]>([])
    const [isLocating, setIsLocating] = useState(false)
    const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null)
    const [isSelecting, setIsSelecting] = useState(false)
    const [selectedCells, setSelectedCells] = useState<SelectedCellInfo[]>([])
    const [showMultiCellActions, setShowMultiCellActions] = useState(false)
    const animationFrameRef = useRef<number | null>(null)
    const boundaryPolygonRef = useRef<turf.Feature<turf.Polygon> | null>(null)
    const cellsInViewRef = useRef<Map<number, { bounds: any; isGoverned: boolean }>>(new Map())
    const lastInteractionTimeRef = useRef<number>(Date.now())
    const [isMapReady, setIsMapReady] = useState(false)

    // Inicializar o polígono de fronteira
    useEffect(() => {
        const coords = saoPauloBoundary.features[0].geometry.coordinates[0]
        const polygon = turf.polygon([coords])
        const simplifiedPolygon = turf.simplify(polygon, { tolerance: 0.0001, highQuality: true })
        boundaryPolygonRef.current = simplifiedPolygon
        setIsMapReady(true)
    }, [])

    // Criar offscreen canvas para melhor performance
    useEffect(() => {
        if (typeof window !== "undefined") {
            offscreenCanvasRef.current = document.createElement("canvas")
            offscreenCanvasRef.current.width = width
            offscreenCanvasRef.current.height = height
        }
    }, [width, height])

    useEffect(() => {
        console.log("CanvasMap montado com dimensões:", { width, height })
        console.log("Canvas ref:", canvasRef.current)
        console.log("Offscreen canvas ref:", offscreenCanvasRef.current)
    }, [width, height])

    // Converter coordenadas lat/lng para pixels
    const latLngToPixel = useCallback(
        (lat: number, lng: number): { x: number; y: number } => {
            const { center, zoom } = viewport
            const scale = Math.pow(2, zoom - 10) * 256

            const x = ((lng - center.lng) * scale) / GRID_SIZE_DEGREES + width / 2 + viewport.dragOffset.x
            const y = ((center.lat - lat) * scale) / GRID_SIZE_DEGREES + height / 2 + viewport.dragOffset.y

            return { x, y }
        },
        [viewport, width, height],
    )

    // Converter pixels para coordenadas lat/lng
    const pixelToLatLng = useCallback(
        (x: number, y: number): { lat: number; lng: number } => {
            const { center, zoom } = viewport
            const scale = Math.pow(2, zoom - 10) * 256

            const lng = center.lng + ((x - width / 2 - viewport.dragOffset.x) * GRID_SIZE_DEGREES) / scale
            const lat = center.lat - ((y - height / 2 - viewport.dragOffset.y) * GRID_SIZE_DEGREES) / scale

            return { lat, lng }
        },
        [viewport, width, height],
    )

    // Calcular células visíveis
    const calculateVisibleCells = useCallback(() => {
        if (!boundaryPolygonRef.current) return

        const topLeft = pixelToLatLng(0, 0)
        const bottomRight = pixelToLatLng(width, height)

        const cellsX = Math.ceil((bottomRight.lng - topLeft.lng) / GRID_SIZE_DEGREES)
        const cellsY = Math.ceil((topLeft.lat - bottomRight.lat) / GRID_SIZE_DEGREES)

        // Limitar o número de células para performance
        const maxCells = 2000
        if (cellsX * cellsY > maxCells && viewport.zoom < 16) return

        const startLat =
            Math.floor((bottomRight.lat - SAO_PAULO_CENTER.lat) / GRID_SIZE_DEGREES) * GRID_SIZE_DEGREES +
            SAO_PAULO_CENTER.lat
        const startLng =
            Math.floor((topLeft.lng - SAO_PAULO_CENTER.lng) / GRID_SIZE_DEGREES) * GRID_SIZE_DEGREES + SAO_PAULO_CENTER.lng

        const newCellsInView = new Map<number, { bounds: any; isGoverned: boolean }>()

        for (let i = 0; i <= cellsY; i++) {
            for (let j = 0; j <= cellsX; j++) {
                const cellLat = startLat + i * GRID_SIZE_DEGREES
                const cellLng = startLng + j * GRID_SIZE_DEGREES
                const cellCenter = turf.point([cellLng + GRID_SIZE_DEGREES / 2, cellLat + GRID_SIZE_DEGREES / 2])

                if (turf.booleanPointInPolygon(cellCenter, boundaryPolygonRef.current)) {
                    const cellNumber = calculateCellNumber(cellLat, cellLng)
                    const isGoverned = governedCells.includes(cellNumber)

                    if (isGoverned || (showGrid && viewport.zoom >= 16)) {
                        newCellsInView.set(cellNumber, {
                            bounds: {
                                north: cellLat + GRID_SIZE_DEGREES,
                                south: cellLat,
                                east: cellLng + GRID_SIZE_DEGREES,
                                west: cellLng,
                            },
                            isGoverned,
                        })
                    }
                }

                if (newCellsInView.size >= maxCells) break
            }
            if (newCellsInView.size >= maxCells) break
        }

        cellsInViewRef.current = newCellsInView
    }, [pixelToLatLng, width, height, viewport, governedCells, showGrid]) // Added missing dependencies

    // Calcular número da célula
    const calculateCellNumber = (lat: number, lng: number): number => {
        const latOffset = Math.round((lat - SAO_PAULO_CENTER.lat) / GRID_SIZE_DEGREES)
        const lngOffset = Math.round((lng - SAO_PAULO_CENTER.lng) / GRID_SIZE_DEGREES)
        return latOffset * 1000000 + lngOffset
    }

    // Renderizar o mapa
    const renderMap = useCallback(() => {
        const canvas = canvasRef.current
        const offscreenCanvas = offscreenCanvasRef.current

        console.log("renderMap chamado:", {
            canvas,
            offscreenCanvas,
            width,
            height,
            viewportCenter: viewport.center,
            zoom: viewport.zoom,
        })

        if (!canvas || !offscreenCanvas) {
            console.error("Canvas ou offscreenCanvas não disponível")
            return
        }

        const ctx = canvas.getContext("2d")
        const offCtx = offscreenCanvas.getContext("2d")

        if (!ctx || !offCtx) {
            console.error("Contexto 2D não disponível")
            return
        }

        // Limpar canvas
        offCtx.fillStyle = "#f0f0f0"
        offCtx.fillRect(0, 0, width, height)

        // Desenhar fronteira de São Paulo
        if (boundaryPolygonRef.current) {
            const coords = boundaryPolygonRef.current.geometry.coordinates[0]
            offCtx.beginPath()
            const firstPoint = latLngToPixel(coords[0][1], coords[0][0])
            offCtx.moveTo(firstPoint.x, firstPoint.y)

            for (let i = 1; i < coords.length; i++) {
                const point = latLngToPixel(coords[i][1], coords[i][0])
                offCtx.lineTo(point.x, point.y)
            }

            offCtx.closePath()
            offCtx.fillStyle = "#ffffff"
            offCtx.fill()
            offCtx.strokeStyle = "#000000"
            offCtx.lineWidth = 2
            offCtx.stroke()
        }

        // Desenhar células
        cellsInViewRef.current.forEach((cell, cellNumber) => {
            const { bounds, isGoverned } = cell
            const topLeft = latLngToPixel(bounds.north, bounds.west)
            const bottomRight = latLngToPixel(bounds.south, bounds.east)
            const width = bottomRight.x - topLeft.x
            const height = topLeft.y - bottomRight.y

            // Verificar se a célula está selecionada
            const isSelected = selectedCells.some((selected) => selected.cellNumber === cellNumber)

            offCtx.strokeStyle = isGoverned ? "#00aa00" : "#000000"
            offCtx.lineWidth = isSelected ? 3 : 1
            offCtx.strokeRect(topLeft.x, topLeft.y, width, height)

            if (isGoverned) {
                offCtx.fillStyle = "rgba(0, 170, 0, 0.2)"
                offCtx.fillRect(topLeft.x, topLeft.y, width, height)
            }

            if (isSelected) {
                offCtx.fillStyle = "rgba(0, 0, 255, 0.2)"
                offCtx.fillRect(topLeft.x, topLeft.y, width, height)
            }

            // Desenhar número da célula se o zoom for suficiente
            if (viewport.zoom >= 18) {
                offCtx.fillStyle = "#000000"
                offCtx.font = "10px Arial"
                offCtx.fillText(cellNumber.toString(), topLeft.x + 5, topLeft.y + 15)
            }
        })

        // Desenhar localização do usuário
        if (userLocation) {
            const point = latLngToPixel(userLocation.lat, userLocation.lng)
            offCtx.beginPath()
            offCtx.arc(point.x, point.y, 8, 0, Math.PI * 2)
            offCtx.fillStyle = "#3388ff"
            offCtx.fill()
            offCtx.strokeStyle = "#ffffff"
            offCtx.lineWidth = 2
            offCtx.stroke()

            // Efeito de ping
            offCtx.beginPath()
            offCtx.arc(point.x, point.y, 12 + Math.sin(Date.now() / 200) * 4, 0, Math.PI * 2)
            offCtx.strokeStyle = "#3388ff"
            offCtx.lineWidth = 2
            offCtx.stroke()
        }

        // Copiar do offscreen canvas para o canvas visível
        ctx.clearRect(0, 0, width, height)
        ctx.drawImage(offscreenCanvas, 0, 0)

        // Continuar animação apenas se houve interação recente
        if (Date.now() - lastInteractionTimeRef.current < 1000) {
            animationFrameRef.current = requestAnimationFrame(renderMap)
        }
    }, [latLngToPixel, viewport, width, height, userLocation, selectedCells, governedCells, showGrid]) // Added missing dependency

    // Buscar células governadas
    const fetchGovernedCells = useCallback(async () => {
        if (!session?.user?.id) return

        try {
            const storedCells = localStorage.getItem("governedCells")
            const storedTimestamp = localStorage.getItem("governedCellsTimestamp")

            if (storedCells && storedTimestamp) {
                const parsedCells = JSON.parse(storedCells)
                const timestamp = Number.parseInt(storedTimestamp, 10)

                // Verificar se os dados armazenados têm menos de 15 minutos
                if (Date.now() - timestamp < 15 * 60 * 1000) {
                    console.log("Using stored governed cells:", parsedCells)
                    return parsedCells.map((cell: any) => cell.cellNumber)
                }
            }

            const response = await fetch(`/api/player/governed-cells?userId=${session.user.id}`)
            if (!response.ok) {
                throw new Error("Failed to fetch governed cells")
            }
            const data = await response.json()
            const cells = data.governedCells
                .map((cell: { cellNumber: number | string }) => {
                    const parsed = Number(cell.cellNumber)
                    return isNaN(parsed) ? null : parsed
                })
                .filter((num: number | null): num is number => num !== null)

            console.log("Governed cells fetched:", cells)

            // Armazenar os dados buscados no localStorage
            localStorage.setItem("governedCells", JSON.stringify(data.governedCells))
            localStorage.setItem("governedCellsTimestamp", Date.now().toString())

            return cells
        } catch (error) {
            console.error("Error fetching governed cells:", error)
            toast.error("Failed to fetch governed cells. Please try again.")
            return []
        }
    }, [session?.user?.id])

    // Localizar usuário
    const locateUser = useCallback(() => {
        setIsLocating(true)
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords
                setUserLocation({ lat: latitude, lng: longitude })
                setViewport((prev) => ({
                    ...prev,
                    center: { lat: latitude, lng: longitude },
                    zoom: 18,
                    dragOffset: { x: 0, y: 0 },
                }))
                setIsLocating(false)
                lastInteractionTimeRef.current = Date.now()
            },
            (error) => {
                console.error("Error getting location:", error.message)
                setIsLocating(false)
                toast.error("Erro ao obter localização. Por favor, verifique suas configurações de localização.")
            },
        )
    }, [])

    // Buscar dados da célula
    const fetchCellData = useCallback(async (cellNumber: number) => {
        try {
            const response = await fetch(`/api/gridcell?cellNumber=${cellNumber}`)
            if (!response.ok) {
                throw new Error("Failed to fetch cell data")
            }
            return (await response.json()) as GridCell | null
        } catch (error) {
            console.error("Error fetching cell data:", error)
            toast.error(`Error: ${error instanceof Error ? error.message : "Unknown error"}. Please try again.`)
            return null
        }
    }, [])

    // Manipular clique na célula
    const handleCellClick = useCallback(
        async (x: number, y: number) => {
            const { lat, lng } = pixelToLatLng(x, y)
            const latOffset = Math.round((lat - SAO_PAULO_CENTER.lat) / GRID_SIZE_DEGREES)
            const lngOffset = Math.round((lng - SAO_PAULO_CENTER.lng) / GRID_SIZE_DEGREES)
            const cellNumber = latOffset * 1000000 + lngOffset

            // Verificar se a célula está no mapa
            if (!cellsInViewRef.current.has(cellNumber)) return

            if (isSelecting) {
                // Modo de seleção múltipla
                if (selectedCells.length < 5 && !selectedCells.some((c) => c.cellNumber === cellNumber)) {
                    const cellData = await fetchCellData(cellNumber)
                    setSelectedCells((prev) => [...prev, { cellNumber, data: cellData }])
                }
            } else {
                // Seleção única
                const cellData = await fetchCellData(cellNumber)
                if (cellData) {
                    setSelectedCell(cellData)
                } else {
                    toast.error("Célula não encontrada no banco de dados")
                }
            }

            lastInteractionTimeRef.current = Date.now()
        },
        [pixelToLatLng, isSelecting, selectedCells, fetchCellData],
    )

    // Manipular eventos de mouse
    const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
        const rect = e.currentTarget.getBoundingClientRect()
        const x = e.clientX - rect.left
        const y = e.clientY - rect.top

        setViewport((prev) => ({
            ...prev,
            isDragging: true,
            dragStart: { x, y },
        }))

        lastInteractionTimeRef.current = Date.now()
    }, [])

    const handleMouseMove = useCallback(
        (e: React.MouseEvent<HTMLCanvasElement>) => {
            if (!viewport.isDragging || !viewport.dragStart) return

            const rect = e.currentTarget.getBoundingClientRect()
            const x = e.clientX - rect.left
            const y = e.clientY - rect.top

            const dx = x - viewport.dragStart.x
            const dy = y - viewport.dragStart.y

            setViewport((prev) => ({
                ...prev,
                dragOffset: { x: prev.dragOffset.x + dx, y: prev.dragOffset.y + dy },
                dragStart: { x, y },
            }))

            lastInteractionTimeRef.current = Date.now()
        },
        [viewport],
    )

    const handleMouseUp = useCallback(() => {
        if (!viewport.isDragging) return

        // Atualizar centro do mapa com base no deslocamento
        const { center, dragOffset, zoom } = viewport
        const scale = Math.pow(2, zoom - 10) * 256

        const newLng = center.lng - (dragOffset.x * GRID_SIZE_DEGREES) / scale
        const newLat = center.lat + (dragOffset.y * GRID_SIZE_DEGREES) / scale

        setViewport((prev) => ({
            ...prev,
            center: { lat: newLat, lng: newLng },
            isDragging: false,
            dragStart: null,
            dragOffset: { x: 0, y: 0 },
        }))

        lastInteractionTimeRef.current = Date.now()
    }, [viewport])

    const handleWheel = useCallback(
        (e: React.WheelEvent<HTMLCanvasElement>) => {
            e.preventDefault()

            const rect = e.currentTarget.getBoundingClientRect()
            const x = e.clientX - rect.left
            const y = e.clientY - rect.top

            // Ponto sob o cursor antes do zoom
            const pointBefore = pixelToLatLng(x, y)

            // Calcular novo zoom
            const delta = e.deltaY > 0 ? -1 : 1
            const newZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, viewport.zoom + delta * 0.5))

            if (newZoom === viewport.zoom) return

            // Atualizar viewport com novo zoom
            setViewport((prev) => ({
                ...prev,
                zoom: newZoom,
            }))

            // Ponto sob o cursor após o zoom
            const pointAfter = pixelToLatLng(x, y)

            // Ajustar centro para manter o ponto sob o cursor
            setViewport((prev) => ({
                ...prev,
                center: {
                    lat: prev.center.lat + (pointBefore.lat - pointAfter.lat),
                    lng: prev.center.lng + (pointBefore.lng - pointAfter.lng),
                },
                zoom: newZoom,
            }))

            lastInteractionTimeRef.current = Date.now()
        },
        [viewport, pixelToLatLng],
    )

    // Buscar células governadas ao carregar
    useEffect(() => {
        if (session?.user?.id) {
            fetchGovernedCells().then((cells) => {
                if (cells) {
                    setGovernedCells(cells)
                }
            })
        }
    }, [session?.user?.id, fetchGovernedCells])

    // Calcular células visíveis quando o viewport muda
    useEffect(() => {
        calculateVisibleCells()
    }, [viewport, governedCells, showGrid]) //Corrected dependency

    // Iniciar loop de renderização
    useEffect(() => {
        if (isMapReady) {
            animationFrameRef.current = requestAnimationFrame(renderMap)
        }

        return () => {
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current)
            }
        }
    }, [renderMap, isMapReady, calculateVisibleCells]) //Removed unnecessary dependencies

    // Manipular redimensionamento da janela
    useEffect(() => {
        const handleResize = () => {
            if (offscreenCanvasRef.current) {
                offscreenCanvasRef.current.width = width
                offscreenCanvasRef.current.height = height
            }
            lastInteractionTimeRef.current = Date.now()
        }

        window.addEventListener("resize", handleResize)
        return () => window.removeEventListener("resize", handleResize)
    }, [width, height])

    // Manipular navegação para célula específica
    useEffect(() => {
        const handleNavigateToCell = async (event: CustomEvent<{ cellNumber: number }>) => {
            try {
                const cellData = await fetchCellData(event.detail.cellNumber)
                if (cellData && cellData.coordinates) {
                    const centerLat = (cellData.coordinates.latRange[0] + cellData.coordinates.latRange[1]) / 2
                    const centerLng = (cellData.coordinates.lngRange[0] + cellData.coordinates.lngRange[1]) / 2

                    setViewport((prev) => ({
                        ...prev,
                        center: { lat: centerLat, lng: centerLng },
                        zoom: 18,
                        dragOffset: { x: 0, y: 0 },
                    }))

                    setSelectedCell(cellData)
                    lastInteractionTimeRef.current = Date.now()
                }
            } catch (error) {
                console.error("Error navigating to cell:", error)
                toast.error("Erro ao navegar para o bloco")
            }
        }

        window.addEventListener("navigateToCell", handleNavigateToCell as EventListener)
        return () => {
            window.removeEventListener("navigateToCell", handleNavigateToCell as EventListener)
        }
    }, [fetchCellData])

    // Manipular busca de célula
    const handleSearch = useCallback(async (query: string) => {
        try {
            const response = await fetch(`/api/search?query=${encodeURIComponent(query)}`)
            if (!response.ok) {
                throw new Error("Failed to search for cell")
            }
            const data = await response.json()
            if (data.cellNumber) {
                const cellData: GridCell = data
                if (cellData.coordinates) {
                    const centerLat = (cellData.coordinates.latRange[0] + cellData.coordinates.latRange[1]) / 2
                    const centerLng = (cellData.coordinates.lngRange[0] + cellData.coordinates.lngRange[1]) / 2

                    setViewport((prev) => ({
                        ...prev,
                        center: { lat: centerLat, lng: centerLng },
                        zoom: 18,
                        dragOffset: { x: 0, y: 0 },
                    }))

                    setSelectedCell(cellData)
                    lastInteractionTimeRef.current = Date.now()
                }
            } else {
                toast.error("Bloco não encontrado")
            }
        } catch (error) {
            console.error("Error searching for cell:", error)
            toast.error("Erro ao buscar o bloco. Por favor, tente novamente.")
        }
    }, [])

    // Alternar modo de seleção múltipla
    const toggleSelectionMode = useCallback(() => {
        setIsSelecting((prev) => !prev)
        if (isSelecting) {
            setSelectedCells([])
        } else {
            setSelectedCell(null)
        }
    }, [isSelecting])

    // Limpar seleção múltipla
    const clearMultiSelection = useCallback(() => {
        setSelectedCells([])
        setIsSelecting(false)
    }, [])

    // Mostrar ações para células selecionadas
    const handleMultiCellAction = useCallback(() => {
        if (selectedCells.length === 0) return
        setShowMultiCellActions(true)
    }, [selectedCells])

    return (
        <div className="relative w-full h-full">
            <canvas
                ref={canvasRef}
                width={width}
                height={height}
                className="cursor-grab active:cursor-grabbing"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onClick={(e) => {
                    if (!viewport.isDragging) {
                        const rect = e.currentTarget.getBoundingClientRect()
                        const x = e.clientX - rect.left
                        const y = e.clientY - rect.top
                        handleCellClick(x, y)
                    }
                }}
                onWheel={handleWheel}
            />

            <div className="absolute top-4 left-4 z-[1000] space-y-2">
                <SearchBar onSearch={handleSearch} />

                <button
                    className="bg-white px-4 py-2 rounded shadow hover:bg-gray-100 transition-colors flex items-center justify-center w-full"
                    onClick={() => setShowGrid((prev) => !prev)}
                >
                    {showGrid ? (
                        <>
                            <FaEyeSlash className="mr-2" />
                            Esconder Grid
                        </>
                    ) : (
                        <>
                            <FaEye className="mr-2" />
                            Mostrar Grid
                        </>
                    )}
                </button>

                <button
                    className="bg-white px-4 py-2 rounded shadow hover:bg-gray-100 transition-colors flex items-center justify-center w-full"
                    onClick={locateUser}
                    disabled={isLocating}
                >
                    <FaLocationArrow className="mr-2" />
                    {isLocating ? "Localizando..." : "Encontrar-me"}
                </button>

                <button
                    className={`px-4 py-2 rounded shadow flex items-center justify-center w-full ${isSelecting ? "bg-blue-500 text-white hover:bg-blue-600" : "bg-white hover:bg-gray-100"
                        }`}
                    onClick={toggleSelectionMode}
                >
                    <FaLayerGroup className="mr-2" />
                    {isSelecting ? "Modo Seleção Ativo" : "Modo Seleção"}
                </button>

                {isSelecting && (
                    <>
                        <div className="bg-white p-2 rounded shadow">
                            <p className="text-sm font-medium">Células selecionadas: {selectedCells.length}/5</p>
                        </div>
                        <button
                            className="bg-blue-500 text-white px-4 py-2 rounded shadow hover:bg-blue-600 transition-colors flex items-center justify-center w-full"
                            onClick={handleMultiCellAction}
                            disabled={selectedCells.length === 0}
                        >
                            <FaLayerGroup className="mr-2" />
                            Ações com células ({selectedCells.length})
                        </button>
                        <button
                            className="bg-red-500 text-white px-4 py-2 rounded shadow hover:bg-red-600 transition-colors flex items-center justify-center w-full"
                            onClick={clearMultiSelection}
                        >
                            Cancelar seleção
                        </button>
                    </>
                )}
            </div>

            {selectedCell && !isSelecting && (
                <CellMenu cellNumber={selectedCell.cellNumber} cellData={selectedCell} onClose={() => setSelectedCell(null)} />
            )}

            {showMultiCellActions && (
                <MultiCellActions selectedCells={selectedCells} onClose={() => setShowMultiCellActions(false)} />
            )}

            <div className="absolute bottom-16 right-4 bg-white px-3 py-1 rounded shadow text-sm">
                Zoom: {viewport.zoom.toFixed(1)}
            </div>
        </div>
    )
}

export default CanvasMap

