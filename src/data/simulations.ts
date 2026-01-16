import React from 'react';

export interface Simulation {
  id: string;
  title: string;
  description: string;
  component: React.ComponentType;
  thumbnail?: string; // Optional thumbnail URL
}

import SimplePendulum from "@/simulations/SimplePendulum";
import IdealGasLaw from "@/simulations/IdealGasLaw";

export const simulations: Simulation[] = [
  {
    id: 'pendulum',
    title: 'Simple Pendulum',
    component: SimplePendulum,
    description: 'A classic physics demonstration of simple harmonic motion. Adjust length and gravity to see how they affect the period of oscillation.',
    thumbnail: '/thumbnails/pendulum.png' // Optional
  },
  {
    id: 'ideal-gas',
    title: 'Ideal Gas Law',
    component: IdealGasLaw,
    description: 'Explore the relationship between Pressure, Volume, Temperature, and Number of particles (PV=nRT) with a kinetic molecular simulation.',
  }
];


export function getSimulation(id: string): Simulation | undefined {
  return simulations.find(sim => sim.id === id);
}
