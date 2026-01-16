import Link from 'next/link';

export function Navbar() {
  return (
    <nav className="border-b border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-black/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="text-xl font-bold tracking-tight">
          SimPlatform
        </Link>
        <div className="flex gap-6">
          <Link href="/" className="hover:text-blue-600 transition-colors">
            Home
          </Link>
          <Link href="/gallery" className="hover:text-blue-600 transition-colors">
            Gallery
          </Link>
        </div>
      </div>
    </nav>
  );
}
