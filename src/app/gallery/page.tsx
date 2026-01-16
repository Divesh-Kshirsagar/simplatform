import { simulations } from "@/data/simulations";
import Link from "next/link";

export default function Gallery() {
  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-8">Simulation Gallery</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {simulations.map((sim) => (
          <Link
            key={sim.id}
            href={`/simulation/${sim.id}`}
            className="block group"
          >
            <div className="border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden hover:shadow-lg transition-shadow bg-white dark:bg-gray-900">
              <div className="h-48 bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                 {/* Placeholder or Thumbnail */}
                 <span className="text-4xl text-gray-300">⚛️</span>
              </div>
              <div className="p-6">
                <h2 className="text-xl font-semibold mb-2 group-hover:text-blue-600 transition-colors">
                  {sim.title}
                </h2>
                <p className="text-gray-600 dark:text-gray-400 text-sm">
                  {sim.description}
                </p>
              </div>
            </div>
          </Link>
        ))}
      </div>
      {simulations.length === 0 && (
        <p className="text-center text-gray-500">No simulations available yet.</p>
      )}
    </div>
  );
}
