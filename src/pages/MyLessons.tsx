import React from 'react';
import { Heart, BookOpen, Trophy, Star, Zap, Headphones, Play } from 'lucide-react';
import LessonCard from '../components/LessonCard';
import { MagicCard } from '../components/ui/magic-card';
import { useFavorites } from '../contexts/FavoritesContext';
import { allLessonsMetadata } from '../data/lessonsMetadata';

// Usar dados centralizados das lições, adicionando ícone
const allLessons = allLessonsMetadata.map(lesson => ({
  ...lesson,
  icon: <BookOpen className="w-6 h-6" />
}));

const MyLessons: React.FC = () => {
  const { favorites } = useFavorites();

  // Debug: Log dos favoritos carregados
  console.log('Favoritos em MyLessons:', favorites);
  console.log('Todas as lições disponíveis:', allLessons.map(l => l.id));

  // Filtrar apenas as lições que estão nos favoritos
  const favoriteLessons = allLessons.filter(lesson => favorites.includes(lesson.id));
  
  console.log('Lições favoritas filtradas:', favoriteLessons.map(l => l.id));

  const totalFavorites = favoriteLessons.length;
  const completedFavorites = favoriteLessons.filter(lesson => lesson.completed).length;
  const averageProgress = totalFavorites > 0 
    ? Math.round(favoriteLessons.reduce((sum, lesson) => sum + lesson.progress, 0) / totalFavorites)
    : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100 dark:from-gray-900 dark:via-blue-900 dark:to-indigo-900">
      {/* Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-red-500 to-pink-600 px-6 py-12 text-white">
        <div className="absolute inset-0 bg-black/10 backdrop-blur-sm"></div>
        <div className="relative z-10 text-center">
          <div className="mb-6">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 rounded-2xl backdrop-blur-md border border-white/30 mb-6">
              <Heart className="w-10 h-10 text-white fill-current" />
            </div>
          </div>
          
          <h1 className="text-3xl font-bold mb-2">Minhas Lições</h1>
          <p className="text-pink-100">
            Suas lições favoritas em um só lugar
          </p>
          
          <div className="mt-6 grid grid-cols-3 gap-4">
            <div className="p-4 bg-white/10 backdrop-blur-md rounded-ios-xl border border-white/20">
              <div className="text-2xl font-bold">{totalFavorites}</div>
              <div className="text-sm text-pink-100">Favoritas</div>
            </div>
            <div className="p-4 bg-white/10 backdrop-blur-md rounded-ios-xl border border-white/20">
              <div className="text-2xl font-bold">{completedFavorites}</div>
              <div className="text-sm text-pink-100">Concluídas</div>
            </div>
            <div className="p-4 bg-white/10 backdrop-blur-md rounded-ios-xl border border-white/20">
              <div className="text-2xl font-bold">{averageProgress}%</div>
              <div className="text-sm text-pink-100">Progresso</div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 py-6">
        {totalFavorites > 0 ? (
          <>
            {/* Favorite Lessons Grid */}
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                Suas Lições Favoritas
              </h2>
              <div className="space-y-4">
                {favoriteLessons.map((lesson, index) => (
                  <LessonCard key={lesson.id} lesson={lesson} />
                ))}
              </div>
            </div>
          </>
        ) : (
          /* Empty State */
          <MagicCard className="p-12 text-center">
            <div className="mb-6">
              <div className="w-24 h-24 mx-auto bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
                <Heart className="w-12 h-12 text-gray-400" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                Nenhuma lição favorita ainda
              </h3>
              <p className="text-gray-600 dark:text-gray-300 max-w-md mx-auto">
                Explore as lições disponíveis e toque no ícone de coração para adicionar suas favoritas aqui.
              </p>
            </div>

            <div className="space-y-4">
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-ios-xl">
                <div className="flex items-center justify-center gap-3 text-blue-600 dark:text-blue-400">
                  <Zap className="w-5 h-5" />
                  <span className="font-medium">Dica: Use o coração para favoritar lições!</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto">
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-ios-lg text-center">
                  <BookOpen className="w-6 h-6 mx-auto mb-2 text-blue-500" />
                  <div className="text-sm font-medium text-gray-700 dark:text-gray-300">Explorar</div>
                  <div className="text-xs text-gray-500">Lições</div>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-ios-lg text-center">
                  <Star className="w-6 h-6 mx-auto mb-2 text-yellow-500" />
                  <div className="text-sm font-medium text-gray-700 dark:text-gray-300">Favoritar</div>
                  <div className="text-xs text-gray-500">& Salvar</div>
                </div>
              </div>
            </div>
          </MagicCard>
        )}
      </div>
    </div>
  );
};

export default MyLessons;
