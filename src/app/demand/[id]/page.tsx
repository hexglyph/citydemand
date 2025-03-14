import DemandDetails from "@/components/DemandDetails"

export default function DemandPage({ params }: { params: { id: string } }) {
    return (
        <div className="container mx-auto px-4 py-8">
            <DemandDetails demandId={params.id} />
        </div>
    )
}

