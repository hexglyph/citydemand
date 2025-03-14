"use client"

import { useState } from "react"
import CanvasMapWrapper from "./CanvasMapWrapper"
import MapWrapper from "./MapWrapper"

export default function MapComparison() {
    const [activeMap, setActiveMap] = useState<"canvas" | "google">("canvas")

    return (
        <div className="w-full h-full flex flex-col">
            <div className="bg-white p-2 flex justify-center space-x-4 shadow-md">
                <button
                    className={`px-4 py-2 rounded ${activeMap === "canvas" ? "bg-blue-500 text-white" : "bg-gray-200"}`}
                    onClick={() => setActiveMap("canvas")}
                >
                    Versão Canvas
                </button>
                <button
                    className={`px-4 py-2 rounded ${activeMap === "google" ? "bg-blue-500 text-white" : "bg-gray-200"}`}
                    onClick={() => setActiveMap("google")}
                >
                    Versão Google Maps
                </button>
            </div>

            <div className="flex-grow relative">{activeMap === "canvas" ? <CanvasMapWrapper /> : <MapWrapper />}</div>

            <div className="bg-white p-2 text-sm text-center">
                {activeMap === "canvas"
                    ? "Versão Canvas: Melhor performance, menor consumo de dados"
                    : "Versão Google Maps: Mais recursos, maior precisão"}
            </div>
        </div>
    )
}

