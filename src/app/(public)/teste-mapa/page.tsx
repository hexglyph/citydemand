"use client"

import { useState, useEffect } from "react"
import SimpleMap from "@/components/SimpleMap"

export default function TestMapPage() {
    const [dimensions, setDimensions] = useState({ width: 800, height: 600 })
    const [isClient, setIsClient] = useState(false)

    useEffect(() => {
        setIsClient(true)

        const updateDimensions = () => {
            setDimensions({
                width: window.innerWidth,
                height: window.innerHeight - 100, // Deixar espaço para o cabeçalho
            })
        }

        updateDimensions()
        window.addEventListener("resize", updateDimensions)

        return () => window.removeEventListener("resize", updateDimensions)
    }, [])

    if (!isClient) {
        return <div>Carregando...</div>
    }

    return (
        <div className="p-4">
            <h1 className="text-2xl font-bold mb-4">Teste do Mapa Canvas</h1>
            <div className="border border-gray-300 bg-gray-100">
                <SimpleMap width={dimensions.width - 32} height={dimensions.height - 100} />
            </div>
            <div className="mt-4">
                <p>
                    Dimensões: {dimensions.width} x {dimensions.height}
                </p>
            </div>
        </div>
    )
}

