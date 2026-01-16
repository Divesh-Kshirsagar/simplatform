import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-col items-center justify-center py-20 px-4 text-center">
      <h1 className="text-5xl md:text-7xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-purple-600 mb-6">
        Unlock the Physics
      </h1>
      <p className="text-xl md:text-2xl text-gray-600 dark:text-gray-300 max-w-2xl mb-10">
        Interactive simulations for students to visualize and understand complex concepts.
        Strictly functional. Fast. Browser-side only.
      </p>
      <div className="flex gap-4">
        <Link 
          href="/gallery" 
          className="px-8 py-4 bg-blue-600 text-white rounded-xl font-semibold text-lg hover:bg-blue-700 hover:scale-105 transition-all shadow-lg"
        >
          Explore Simulations
        </Link>
        <Link 
          href="https://github.com" 
          target="_blank"
          className="px-8 py-4 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white rounded-xl font-semibold text-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-all"
        >
          GitHub
        </Link>
      </div>
    </main>
  );
}
