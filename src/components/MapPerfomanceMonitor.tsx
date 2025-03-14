"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"

interface MapPerformanceMonitorProps {
    visible?: boolean
}

const MapPerformanceMonitor: React.FC<MapPerformanceMonitorProps> = ({ visible = true }) => {
    const [fps, setFps] = useState(0)
    const [memoryUsage, setMemoryUsage] = useState<number | null>(null)
    const [renderTime, setRenderTime] = useState(0)

    const frameCountRef = useRef(0)
    const lastTimeRef = useRef(performance.now())
    const renderStartTimeRef = useRef(0)

    useEffect(() => {
        if (!visible) return

        let animationFrameId: number

        const updateStats = () => {
            // Calcular FPS
            const now = performance.now()
            frameCountRef.current++

            if (now - lastTimeRef.current >= 1000) {
                setFps(Math.round((frameCountRef.current * 1000) / (now - lastTimeRef.current)))
                frameCountRef.current = 0
                lastTimeRef.current = now
            }

            // Calcular tempo de renderização
            if (renderStartTimeRef.current === 0) {
                renderStartTimeRef.current = now
            } else {
                setRenderTime(now - renderStartTimeRef.current)
                renderStartTimeRef.current = now
            }

            // Obter uso de memória se disponível
            if (window.performance && (performance as any).memory) {
                setMemoryUsage((performance as any).memory.usedJSHeapSize / (1024 * 1024))
            }

            animationFrameId = requestAnimationFrame(updateStats)
        }

        updateStats()

        return () => {
            cancelAnimationFrame(animationFrameId)
        }
    }, [visible])

    if (!visible) return null

    return (
        <div className="absolute bottom-20 left-4 bg-white bg-opacity-80 p-2 rounded shadow text-xs font-mono">
            <div>FPS: {fps}</div>
            {memoryUsage !== null && <div>Memória: {memoryUsage.toFixed(1)} MB</div>}
            <div>Render: {renderTime.toFixed(2)} ms</div>
        </div>
    )
}

export default MapPerformanceMonitor

