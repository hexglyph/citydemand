import Link from "next/link";

export default function PlayerMenuPublic() {
    return (
        <div className="fixed bottom-0 left-0 right-0 bg-gray-800 text-white p-4 flex justify-between items-center z-[9999]">
            <div className="text-xl font-bold">SPCity</div>
            <div>
                <Link
                    href="/api/auth/signin/google"
                    className="bg-red-600 text-white px-4 py-2 rounded mr-2 hover:bg-red-700 transition-colors"
                >
                    Login com Google
                </Link>
            </div>
        </div>
    )
}

