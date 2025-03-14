"use client"

import { useEffect, useState } from "react"
import dynamic from "next/dynamic"
import { Suspense } from "react"
import MapPerformanceMonitor from "@/components/MapPerfomanceMonitor"

const CanvasMap = dynamic(() => import("@/components/CanvasMaps"), {
    ssr: false,
    loading: () => <p>Carregando o mapa...</p>,
})

export default function CanvasMapWrapper() {
    const [mapDimensions, setMapDimensions] = useState({ width: 0, height: 0 })
    const [isClient, setIsClient] = useState(false)
    const [showPerformanceStats, setShowPerformanceStats] = useState(false)

    useEffect(() => {
        setIsClient(true)

        // Definir dimensões iniciais imediatamente
        const windowHeight = window.innerHeight
        const windowWidth = window.innerWidth

        setMapDimensions({
            width: windowWidth,
            height: windowHeight,
        })

        const updateDimensions = () => {
            const playerMenu = document.getElementById("player-menu")
            const topMenu = document.querySelector("[data-topmenu]")

            const windowHeight = window.innerHeight
            const windowWidth = window.innerWidth

            let height = windowHeight

            if (playerMenu) {
                height -= playerMenu.offsetHeight
            }

            if (topMenu) {
                height -= topMenu.offsetHeight
            }

            setMapDimensions({
                width: windowWidth,
                height: height,
            })
        }

        // Executar updateDimensions após um pequeno delay para garantir que os elementos estejam carregados
        setTimeout(updateDimensions, 100)
        window.addEventListener("resize", updateDimensions)

        // Habilitar estatísticas de desempenho com tecla P
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "p" || e.key === "P") {
                setShowPerformanceStats((prev) => !prev)
            }
        }

        window.addEventListener("keydown", handleKeyDown)

        return () => {
            window.removeEventListener("resize", updateDimensions)
            window.removeEventListener("keydown", handleKeyDown)
        }
    }, [])

    if (!isClient) return null

    return (
        <div
            style={{
                height: isClient ? mapDimensions.height : "100vh",
                width: "100%",
                overflow: "hidden",
                position: "relative",
                background: "#f0f0f0", // Adicionar um background para visualizar o container
            }}
        >
            {isClient ? (
                <Suspense fallback={<div className="w-full h-full flex items-center justify-center">Carregando o mapa...</div>}>
                    <CanvasMap width={mapDimensions.width} height={mapDimensions.height} />
                    <MapPerformanceMonitor visible={showPerformanceStats} />
                </Suspense>
            ) : (
                <div className="w-full h-full flex items-center justify-center">Inicializando mapa...</div>
            )}
        </div>
    )
}

