"use client";

import { getSimulation } from "@/data/simulations";
import React from 'react';

export default function SimulationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = React.use(params);

  
  // NOTE: params is async in future Next.js, but currently usually sync-ish or passed as prop. 
  // However, safe practice in Next 15 is to await it if it's a promise, but in client component it's complex.
  // actually default Page is server component by default.
  // Let's make this Client Component if we need interactivity or keep it Server if data is static.
  // The simulations config is static.
  
  const simulation = getSimulation(id);

  if (!simulation) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
         <h1 className="text-2xl font-bold text-red-500">Simulation not found</h1>
      </div>
    );
  }

  const Component = simulation.component;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">{simulation.title}</h1>
        <p className="text-gray-600 dark:text-gray-400">{simulation.description}</p>
      </div>
      
      <div className="border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden bg-white dark:bg-black shadow-sm h-[600px] relative">
        <Component />
      </div>
    </div>
  );
}
