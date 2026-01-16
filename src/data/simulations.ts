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
import ProjectileDrag from "@/simulations/ProjectileDrag";
import DoublePendulum from "@/simulations/DoublePendulum";
import OrbitalMechanicsSim from "@/simulations/OrbitalMechanics";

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
  },
  {
    id: 'projectile-drag',
    title: 'Projectile Motion with Drag',
    component: ProjectileDrag,
    description: 'Simulate projectile motion with air resistance. Adjust mass, velocity, angle, and drag coefficient to see how real-world physics affects trajectory.',
  },{
    id: 'double-pendulum',
    title: 'Double Pendulum (Chaos)',
    component: DoublePendulum,
    description: 'Explore chaotic motion and sensitivity to initial conditions with this coupled pendulum system.',
  },
  {
    id: 'orbital-mechanics',
    title: 'Orbital Mechanics & Gravity',
    component: OrbitalMechanicsSim,
    description: 'Experiment with planetary orbits using a 2-body physics engine. Adjust Star Mass and initial velocity to see how gravity shapes the path of planets.',
  }
];


export function getSimulation(id: string): Simulation | undefined {
  return simulations.find(sim => sim.id === id);
}
