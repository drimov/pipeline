import { getDatabase } from "@/data/db"
import { seedDatabase } from "@/data/seed-database"

seedDatabase(getDatabase(), new Date())
