import React, { useState, useEffect } from 'react';

// Particle properties
type Particle = {
  id: number;
  style: React.CSSProperties;
};

const PARTICLE_COUNT = 25;
const SPREAD = 180;

const ParticleEffect: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    const generatedParticles = Array.from({ length: PARTICLE_COUNT }).map((_, i) => {
      const angle = (Math.random() * 360) * (Math.PI / 180);
      const radius = 50 + Math.random() * SPREAD;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      const size = Math.random() * 10 + 5;
      const delay = Math.random() * 100;
      const duration = 600 + Math.random() * 400;
      
      return {
        id: i,
        style: {
          '--x': `${x}px`,
          '--y': `${y}px`,
          width: `${size}px`,
          height: `${size}px`,
          animationDelay: `${delay}ms`,
          animationDuration: `${duration}ms`,
          backgroundColor: `hsl(${180 + Math.random() * 60}, 100%, ${60 + Math.random() * 20}%)`, 
        } as React.CSSProperties,
      };
    });
    setParticles(generatedParticles);

    const timer = setTimeout(onComplete, 1200); 
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
      {particles.map(p => (
        <span
          key={p.id}
          className="particle absolute rounded-full"
          style={p.style}
        />
      ))}
    </div>
  );
};

export default ParticleEffect;
