"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface ConfettiPiece {
  id: number;
  x: number;
  y: number;
  rotation: number;
  scale: number;
  color: string;
  velocity: {
    x: number;
    y: number;
  };
  rotationSpeed: number;
}

interface ConfettiProps {
  className?: string;
  colors?: string[];
  particleCount?: number;
  duration?: number;
}

export function Confetti({
  className,
  colors = ["#FFD700", "#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", "#FFEAA7"],
  particleCount = 100,
  duration = 3000,
}: ConfettiProps) {
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    const generateConfetti = () => {
      const pieces: ConfettiPiece[] = [];
      for (let i = 0; i < particleCount; i++) {
        pieces.push({
          id: i,
          x: Math.random() * window.innerWidth,
          y: -20,
          rotation: Math.random() * 360,
          scale: Math.random() * 0.5 + 0.5,
          color: colors[Math.floor(Math.random() * colors.length)],
          velocity: {
            x: (Math.random() - 0.5) * 4,
            y: Math.random() * 3 + 2,
          },
          rotationSpeed: (Math.random() - 0.5) * 10,
        });
      }
      setConfetti(pieces);
    };

    generateConfetti();

    const timer = setTimeout(() => {
      setIsActive(false);
    }, duration);

    return () => clearTimeout(timer);
  }, [particleCount, colors, duration]);

  const confettiVariants = {
    initial: {
      opacity: 1,
      y: -20,
    },
    animate: (piece: ConfettiPiece) => ({
      opacity: [1, 1, 0],
      y: window.innerHeight + 50,
      x: piece.x + piece.velocity.x * 100,
      rotate: piece.rotation + piece.rotationSpeed * 100,
      transition: {
        duration: 3,
        ease: "easeOut",
        opacity: {
          times: [0, 0.8, 1],
          duration: 3,
        },
      },
    }),
  };

  if (!isActive && confetti.length === 0) return null;

  return (
    <div className={cn("fixed inset-0 pointer-events-none z-50", className)}>
      {confetti.map((piece) => (
        <motion.div
          key={piece.id}
          custom={piece}
          variants={confettiVariants}
          initial="initial"
          animate="animate"
          className="absolute"
          style={{
            width: 10 * piece.scale,
            height: 10 * piece.scale,
            backgroundColor: piece.color,
            left: piece.x,
          }}
        />
      ))}
    </div>
  );
} 