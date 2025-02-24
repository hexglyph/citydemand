import { useSession } from "next-auth/react"
import PlayerMenuPublic from "./PlayerMenuPublic"
import PlayerMenuAuthenticated from "./PlayerMenuAuthenticated"

export default function PlayerMenu() {
    const { data: session, status } = useSession()

    if (status === "loading") {
        return null // Loading
    }

    if (!session) {
        return <PlayerMenuPublic />
    }

    return <PlayerMenuAuthenticated session={session} />
}

