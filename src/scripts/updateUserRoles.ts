import { MongoClient } from "mongodb"
import { config } from "dotenv"
import { join } from "path"
import { fileURLToPath } from "url"
import { dirname } from "path"

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

config({ path: join(__dirname, "..", ".env.local") })

async function updateUserRoles() {
    const client = new MongoClient(process.env.MONGODB_URI!)

    try {
        await client.connect()
        console.log("Connected to MongoDB")

        const db = client.db("spcity")
        const playersCollection = db.collection("players")

        // Update all existing users to have the default role if they don't have one
        const result = await playersCollection.updateMany(
            { role: { $exists: false } },
            {
                $set: {
                    role: "user",
                    publicAdminRole: null,
                },
            },
        )

        console.log(`Updated ${result.modifiedCount} users with default roles`)
    } catch (error) {
        console.error("Error updating user roles:", error)
    } finally {
        await client.close()
        console.log("Disconnected from MongoDB")
    }
}

updateUserRoles()

