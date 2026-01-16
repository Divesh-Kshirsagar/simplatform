import React from 'react';

export interface Simulation {
  id: string;
  title: string;
  description: string;
  component: React.ComponentType;
  thumbnail?: string; // Optional thumbnail URL
}

import SimplePendulum from "@/simulations/SimplePendulum";

export const simulations: Simulation[] = [
  {
    id: 'pendulum',
    title: 'Simple Pendulum',
    component: SimplePendulum,
    description: 'A classic physics demonstration of simple harmonic motion. Adjust length and gravity to see how they affect the period of oscillation.',
    thumbnail: '/thumbnails/pendulum.png' // Optional
  }
];


export function getSimulation(id: string): Simulation | undefined {
  return simulations.find(sim => sim.id === id);
}
