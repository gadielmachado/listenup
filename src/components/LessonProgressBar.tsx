import React, { useState, useEffect } from 'react';
import { Clock, Target, Trophy, Star } from 'lucide-react';

interface LessonProgressBarProps {
  currentTrack: number;
  totalTracks: number;
  sessionStartTime: number;
  accuracy?: number;
}

export const LessonProgressBar: React.FC<LessonProgressBarProps> = ({ 
  currentTrack, 
  totalTracks, 
  sessionStartTime,
  accuracy = 0
}) => {
  const [sessionTime, setSessionTime] = useState('0:00');
  
  const progress = ((currentTrack + 1) / totalTracks) * 100;
  
  // Atualizar tempo de sessão a cada segundo
  useEffect(() => {
    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - sessionStartTime) / 1000);
      const minutes = Math.floor(elapsed / 60);
      const seconds = elapsed % 60;
      setSessionTime(`${minutes}:${seconds.toString().padStart(2, '0')}`);
    }, 1000);

    return () => clearInterval(interval);
  }, [sessionStartTime]);

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-lg p-4 shadow-lg border border-gray-200/50 dark:border-gray-700/50">
      {/* Progress Bar */}
      <div className="mb-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Progresso da Lição
          </span>
          <span className="text-sm font-bold text-gray-900 dark:text-white">
            {currentTrack + 1} / {totalTracks}
          </span>
        </div>
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <div 
            className="bg-gradient-to-r from-blue-500 to-indigo-600 h-2 rounded-full transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-1 text-xs text-gray-600 dark:text-gray-400">
          {Math.round(progress)}% concluído
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="flex flex-col items-center">
          <div className="flex items-center justify-center w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-full mb-1">
            <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="text-xs font-semibold text-gray-900 dark:text-white">
            {sessionTime}
          </div>
          <div className="text-xs text-gray-600 dark:text-gray-400">
            Tempo
          </div>
        </div>

        <div className="flex flex-col items-center">
          <div className="flex items-center justify-center w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-full mb-1">
            <Target className="w-4 h-4 text-green-600 dark:text-green-400" />
          </div>
          <div className="text-xs font-semibold text-gray-900 dark:text-white">
            {Math.round(accuracy)}%
          </div>
          <div className="text-xs text-gray-600 dark:text-gray-400">
            Precisão
          </div>
        </div>

        <div className="flex flex-col items-center">
          <div className="flex items-center justify-center w-8 h-8 bg-purple-100 dark:bg-purple-900/30 rounded-full mb-1">
            <Star className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          <div className="text-xs font-semibold text-gray-900 dark:text-white">
            {Math.round(progress * 2)}
          </div>
          <div className="text-xs text-gray-600 dark:text-gray-400">
            XP
          </div>
        </div>
      </div>
    </div>
  );
}; 