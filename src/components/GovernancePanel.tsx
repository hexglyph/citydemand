"use client"

import { useState, useEffect, useCallback } from "react"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { claimGovernance, clearExpiredGovernance } from "@/app/actions/governance"
import { } from "@/app/actions/governance"
import { FaCrown, FaMapMarkerAlt } from "react-icons/fa"
import { toast } from "react-toastify"

interface GovernancePanelProps {
    cellId: string
    governance?: {
        governorId: string
        governorName: string | null | undefined
        claimedAt: Date
        expiresAt: Date
    }
}

export function GovernancePanel({ cellId, governance }: GovernancePanelProps) {
    const { data: session } = useSession();
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [localGovernance, setLocalGovernance] = useState<{
        governorId: string;
        governorName: string | null | undefined;
        claimedAt: Date;
        expiresAt: Date;
    } | undefined>(governance);

    useEffect(() => {
        setLocalGovernance(governance);
    }, [governance]);

    const handleClaimGovernance = useCallback(async () => {
        if (!session) {
            toast.error("Você precisa estar logado para reivindicar governança.");
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            const position = await new Promise<GeolocationPosition>((resolve, reject) => {
                if (!navigator.geolocation) {
                    reject(new Error("Geolocalização não suportada"));
                    return;
                }
                navigator.geolocation.getCurrentPosition(resolve, reject, {
                    enableHighAccuracy: true,
                    timeout: 5000,
                    maximumAge: 0,
                });
            });

            const result = await claimGovernance(cellId, {
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
            });

            if (result.success && result.governance) {
                setLocalGovernance({
                    governorId: result.governance.governorId,
                    governorName: result.governance.governorName,
                    claimedAt: new Date(result.governance.claimedAt),
                    expiresAt: new Date(result.governance.expiresAt),
                });
                toast.success(result.message);

                window.dispatchEvent(
                    new CustomEvent("governanceUpdated", {
                        detail: {
                            cellId,
                            governance: result.governance,
                        },
                    })
                );
            } else {
                setError(result.message);
                toast.error(result.message);
            }
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : "Erro ao obter localização";
            setError(errorMessage);
            toast.error(errorMessage);
        } finally {
            setIsLoading(false);
        }
    }, [session, cellId]); // Dependências de handleClaimGovernance

    const handleClearExpiredGovernance = useCallback(async () => {
        try {
            const result = await clearExpiredGovernance(cellId);
            if (result.success) {
                setLocalGovernance(undefined);
                toast.info(result.message);
                window.dispatchEvent(
                    new CustomEvent("governanceUpdated", {
                        detail: {
                            cellId,
                            governance: null,
                        },
                    })
                );
            } else {
                toast.warning(result.message);
            }
        } catch (error) {
            console.error("Error clearing expired governance:", error);
            toast.error("Erro ao limpar dados de governança expirados.");
        }
    }, [cellId]); // Dependências de handleClearExpiredGovernance

    useEffect(() => {
        const checkExpiration = async () => {
            if (localGovernance && new Date(localGovernance.expiresAt) <= new Date()) {
                await handleClearExpiredGovernance();
            }
        };
        checkExpiration();
    }, [handleClearExpiredGovernance, localGovernance]);

    const isExpired = localGovernance && new Date(localGovernance.expiresAt) <= new Date();
    const timeLeft =
        localGovernance && !isExpired
            ? Math.ceil((new Date(localGovernance.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
            : 0;

    return (
        <div className="bg-gray-700 p-4 rounded-lg">
            <h3 className="text-xl font-semibold mb-4 flex items-center">
                <FaCrown className="mr-2 text-yellow-400" />
                Governança
            </h3>

            {localGovernance && !isExpired ? (
                <div className="space-y-2">
                    <p className="text-sm">
                        Governante atual: <span className="font-medium">{localGovernance.governorName ?? "Nenhum"}</span>
                    </p>
                    <p className="text-sm">
                        Tempo restante: <span className="font-medium">{timeLeft} dias</span>
                    </p>
                    {session?.user?.id === localGovernance.governorId && (
                        <div className="mt-2 p-2 bg-green-600/20 rounded-md">
                            <p className="text-sm">Você é o governante deste bloco!</p>
                        </div>
                    )}
                </div>
            ) : (
                <div className="space-y-4">
                    <p className="text-sm text-gray-300">Este bloco não possui um governante ativo.</p>
                    <Button
                        onClick={handleClaimGovernance}
                        disabled={isLoading}
                        className="w-full flex items-center justify-center gap-2"
                    >
                        {isLoading ? (
                            "Reivindicando..."
                        ) : (
                            <>
                                <FaMapMarkerAlt />
                                Reivindicar Governança
                            </>
                        )}
                    </Button>
                    {error && <p className="text-sm text-red-400 mt-2">{error}</p>}
                </div>
            )}
        </div>
    );
}

