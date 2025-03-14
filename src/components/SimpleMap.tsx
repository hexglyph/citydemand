"use client"

import { useEffect, useRef } from "react"

interface SimpleMapProps {
    width: number
    height: number
}

export default function SimpleMap({ width, height }: SimpleMapProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        console.log("SimpleMap montado com dimensões:", { width, height })

        const canvas = canvasRef.current
        if (!canvas) {
            console.error("Canvas não disponível")
            return
        }

        const ctx = canvas.getContext("2d")
        if (!ctx) {
            console.error("Contexto 2D não disponível")
            return
        }

        // Desenhar um grid simples
        ctx.fillStyle = "#f0f0f0"
        ctx.fillRect(0, 0, width, height)

        // Desenhar linhas do grid
        ctx.strokeStyle = "#cccccc"
        ctx.lineWidth = 1

        // Linhas horizontais
        for (let y = 0; y < height; y += 50) {
            ctx.beginPath()
            ctx.moveTo(0, y)
            ctx.lineTo(width, y)
            ctx.stroke()
        }

        // Linhas verticais
        for (let x = 0; x < width; x += 50) {
            ctx.beginPath()
            ctx.moveTo(x, 0)
            ctx.lineTo(x, height)
            ctx.stroke()
        }

        // Desenhar um círculo no centro
        ctx.fillStyle = "blue"
        ctx.beginPath()
        ctx.arc(width / 2, height / 2, 20, 0, Math.PI * 2)
        ctx.fill()

        // Adicionar texto
        ctx.fillStyle = "black"
        ctx.font = "16px Arial"
        ctx.textAlign = "center"
        ctx.fillText(`Canvas Map (${width}x${height})`, width / 2, height / 2 + 50)
    }, [width, height])

    return <canvas ref={canvasRef} width={width} height={height} className="border border-gray-300" />
}

