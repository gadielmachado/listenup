import React, { useState, useMemo, useEffect } from 'react';
import { Search, BookOpen, Filter, ChevronRight, Play, Clock, Trophy, Target } from 'lucide-react';
import LessonCard from '../components/LessonCard';
import { useNavigate } from 'react-router-dom';
import { useCurrentLessonProgress } from '../hooks/useCurrentLessonProgress';
import { useUserStatistics } from '../hooks/useUserStatistics';

const Home: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('todas');
  const [isSearchActive, setIsSearchActive] = useState(false);
  const navigate = useNavigate();

  // Hooks para progresso da lição e estatísticas
  const { 
    currentProgress, 
    hasCurrentProgress, 
    getProgressPercentage,
    fetchCurrentProgress 
  } = useCurrentLessonProgress();
  const { statistics } = useUserStatistics();

  // Listener para eventos de atualização de progresso
  useEffect(() => {
    const handleProgressUpdate = () => {
      console.log('🏠 Home: Evento de atualização de progresso recebido, atualizando dados...');
      fetchCurrentProgress();
    };

    window.addEventListener('progressUpdated', handleProgressUpdate);
    
    return () => {
      window.removeEventListener('progressUpdated', handleProgressUpdate);
    };
  }, [fetchCurrentProgress]);

  // Dados das lições (videoIds corrigidos para corresponder ao lessons.ts)
  const allLessons = [
    {
      id: 1,
      title: "Ross and His Dad Talk About Fatherhood | Friends",
      description: "Aprenda inglês com diálogos autênticos da série Friends",
      duration: "30 seg",
      difficulty: "Intermediário",
      completed: false,
      icon: <BookOpen className="w-6 h-6" />,
      color: "from-blue-500 to-blue-600",
      videoId: "SWBMp1kAScU",
      category: "series"
    },
    {
      id: 2,
      title: "'OUR PRICES HAVE NEVER BEEN LOWER!' - The Office US",
      description: "Aprenda inglês com cenas engraçadas de The Office",
      duration: "32 seg",
      difficulty: "Intermediário",
      completed: false,
      icon: <BookOpen className="w-6 h-6" />,
      color: "from-green-500 to-green-600",
      videoId: "1QQBB3cwNM0",
      category: "series"
    },
    {
      id: 3,
      title: "Keanu Reeves Spills Exciting Details on John Wick: Chapter 4",
      description: "Aprenda inglês com uma entrevista divertida de Keanu Reeves",
      duration: "32 seg",
      difficulty: "Intermediário",
      completed: false,
      icon: <BookOpen className="w-6 h-6" />,
      color: "from-purple-500 to-purple-600",
      videoId: "6AkgL3ZhAfE",
      category: "entrevistas"
    },
    {
      id: 4,
      title: "STORYTIME FROM ANONYMOUS",
      description: "Aprenda inglês com histórias reais enviadas por pessoas anônimas",
      duration: "19 seg",
      difficulty: "Avançado",
      completed: false,
      icon: <BookOpen className="w-6 h-6" />,
      color: "from-red-500 to-red-600",
      videoId: "WyqtC109hxM",
      category: "educativo"
    },
    {
      id: 5,
      title: "How I Met Your Mother | Season 1 | Marriage Agency",
      description: "Aprenda inglês com diálogos rápidos e situações cômicas",
      duration: "28 seg",
      difficulty: "Avançado",
      completed: false,
      icon: <BookOpen className="w-6 h-6" />,
      color: "from-pink-500 to-pink-600",
      videoId: "A58ckZiiZ_Q",
      category: "series"
    },
    {
      id: 6,
      title: "Joe Rogan Experience #2308 - Jordan Peterson",
      description: "Aprenda inglês com conversas profundas sobre relacionamentos e casamento",
      duration: "58 seg",
      difficulty: "Avançado",
      completed: false,
      icon: <BookOpen className="w-6 h-6" />,
      color: "from-indigo-500 to-indigo-600",
      videoId: "QBEZhjnZTks",
      category: "entrevistas"
    },
    {
      id: 7,
      title: "Inside The Spiritual Mind of Will Smith",
      description: "Aprenda inglês com reflexões profundas sobre espiritualidade e conexão humana",
      duration: "24 seg",
      difficulty: "Avançado",
      completed: false,
      icon: <BookOpen className="w-6 h-6" />,
      color: "from-yellow-500 to-yellow-600",
      videoId: "yRmkNCw5Ibo",
      category: "entrevistas"
    },
    {
      id: 8,
      title: "Sheldon Loses His Confidential Notebook | The Big Bang Theory",
      description: "Aprenda inglês com diálogos engraçados entre Sheldon e Penny",
      duration: "34 seg",
      difficulty: "Intermediário",
      completed: false,
      icon: <BookOpen className="w-6 h-6" />,
      color: "from-teal-500 to-teal-600",
      videoId: "irUxaJeJRm0",
      category: "series"
    },
    {
      id: 9,
      title: "1955 vs 2025, who actually had it better?",
      description: "Aprenda inglês com discussões sobre economia e prosperidade",
      duration: "35 seg",
      difficulty: "Avançado",
      completed: false,
      icon: <BookOpen className="w-6 h-6" />,
      color: "from-orange-500 to-orange-600",
      videoId: "J4qqIJ312zI",
      category: "educativo"
    },
    {
      id: 10,
      title: "I'm Broke, What Business Do I Start?",
      description: "Aprenda inglês com dicas de empreendedorismo e desenvolvimento profissional",
      duration: "33 seg",
      difficulty: "Avançado",
      completed: false,
      icon: <BookOpen className="w-6 h-6" />,
      color: "from-violet-500 to-violet-600",
      videoId: "nIk3DedjxJM",
      category: "educativo"
    },
    {
      id: 11,
      title: "Examining which careers are most at-risk for AI impacts",
      description: "Aprenda inglês com discussões sobre IA e impactos no mercado de trabalho",
      duration: "41 seg",
      difficulty: "Avançado",
      completed: false,
      icon: <BookOpen className="w-6 h-6" />,
      color: "from-cyan-500 to-cyan-600",
      videoId: "6GaWpvH7k6I",
      category: "educativo"
    },
    {
      id: 12,
      title: "What I Spend Living Alone in NYC in a week! (vlog)",
      description: "Aprenda inglês com um vlog sobre gastos e vida real em Nova York",
      duration: "46 seg",
      difficulty: "Intermediário",
      completed: false,
      icon: <BookOpen className="w-6 h-6" />,
      color: "from-emerald-500 to-emerald-600",
      videoId: "5agSNGzWHAU",
      category: "vlog"
    },
         {
       id: 13,
       title: "Understand everything but still can't speak? Watch this.",
       description: "Aprenda inglês sobre vocabulário passivo vs ativo e como melhorar sua fala",
       duration: "34 seg",
       difficulty: "Avançado",
       completed: false,
       icon: <BookOpen className="w-6 h-6" />,
       color: "from-slate-500 to-slate-600",
       videoId: "kcmTr-M9GJ8",
       category: "educativo"
     },
     {
       id: 14,
       title: "The Steve Harvey Interview | EP. 119",
       description: "Aprenda inglês com uma entrevista sincera sobre relacionamentos e comédia",
       duration: "57 seg",
       difficulty: "Intermediário",
       completed: false,
       icon: <BookOpen className="w-6 h-6" />,
       color: "from-amber-500 to-amber-600",
       videoId: "EsUYAZzBqZ8",
       category: "entrevistas"
     },
         {
      id: 15,
      title: "Rick & Morty - Retarded",
      description: "Aprenda inglês com diálogos filosóficos e humor inteligente de Rick & Morty",
      duration: "34 seg",
      difficulty: "Avançado",
      completed: false,
      icon: <BookOpen className="w-6 h-6" />,
      color: "from-lime-500 to-lime-600",
      videoId: "eOBoKxEcVAA",
      category: "series"
    },
    {
      id: 16,
      title: "Megamind Discovers Metro Man Is Still Alive",
      description: "Aprenda inglês com uma cena divertida do filme Megamind",
      duration: "41 seg",
      difficulty: "Intermediário",
      completed: false,
      icon: <BookOpen className="w-6 h-6" />,
      color: "from-sky-500 to-sky-600",
      videoId: "9e9bmbZsrbA",
      category: "filmes"
    }
    ,
    {
      id: 17,
      title: "My Productivity Strategy to Reset, Get Unstuck, and Focus on the Right Things",
      description: "Aprenda inglês com uma estratégia de produtividade para destravar e focar no que importa",
      duration: "31 seg",
      difficulty: "Intermediário",
      completed: false,
      icon: <BookOpen className="w-6 h-6" />,
      color: "from-rose-500 to-rose-600",
      videoId: "oZDzd8jpGWc",
      category: "educativo"
    },
    {
      id: 18,
      title: "The Ones That Make You Laugh | Friends",
      description: "Aprenda inglês com diálogos engraçados e situações cômicas da série Friends",
      duration: "38 seg",
      difficulty: "Fácil",
      completed: false,
      icon: <BookOpen className="w-6 h-6" />,
      color: "from-fuchsia-500 to-fuchsia-600",
      videoId: "Lhpu3GdlV3w",
      category: "series"
    },
    {
      id: 19,
      title: "The Full Bull Pen | Brooklyn Nine-Nine",
      description: "Aprenda inglês com diálogos engraçados da série Brooklyn Nine-Nine",
      duration: "28 seg",
      difficulty: "Intermediário",
      completed: false,
      icon: <BookOpen className="w-6 h-6" />,
      color: "from-amber-500 to-amber-600",
      videoId: "lFqqXYVdrUs",
      category: "series"
    }
  ];

  // Categorias para filtros
  const categories = [
    { id: 'todas', label: 'Todas', icon: '🔥' },
    { id: 'series', label: 'Séries', icon: '📺' },
    { id: 'filmes', label: 'Filmes', icon: '🎬' },
    { id: 'entrevistas', label: 'Entrevistas', icon: '🎤' },
    { id: 'educativo', label: 'Educativo', icon: '🎓' },
    { id: 'vlog', label: 'Vlogs', icon: '📹' }
  ];

  // Formatar dados da lição atual baseado no progresso real
  const getCurrentLessonData = () => {
    if (!currentProgress) return null;
    
    const progressPercentage = getProgressPercentage();
    const timeStudiedFormatted = `${Math.floor(currentProgress.time_spent_seconds / 60)}min ${currentProgress.time_spent_seconds % 60}s estudados`;
    
    console.log(`🏠 Home: Exibindo progresso - Lição ${currentProgress.lesson_id}, Track ${currentProgress.track_progress} (Segmento ${currentProgress.track_progress + 1})`);
    
    return {
      id: currentProgress.lesson_id,
      title: currentProgress.lesson_title,
      segment: currentProgress.track_progress + 1, // +1 porque track_progress é 0-indexed
      totalSegments: currentProgress.total_tracks,
      progress: progressPercentage,
      timeStudied: timeStudiedFormatted
    };
  };

  const currentLessonData = getCurrentLessonData();

  // Filtrar lições com base na busca e categoria
  const filteredLessons = useMemo(() => {
    return allLessons.filter(lesson => {
      const matchesSearch = lesson.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           lesson.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'todas' || lesson.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchTerm, selectedCategory]);

  const handleSearchFocus = () => {
    setIsSearchActive(true);
  };

  const handleSearchClose = () => {
    setIsSearchActive(false);
    setSearchTerm('');
    setSelectedCategory('todas');
  };

  const handleContinueLesson = () => {
    if (currentLessonData) {
      navigate(`/lesson/${currentLessonData.id}`);
    }
  };

  if (isSearchActive) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Search Header */}
        <div className="bg-white dark:bg-gray-800 p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Pesquisar lições..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-gray-100 dark:bg-gray-700 border-2 border-blue-500 rounded-xl focus:outline-none text-gray-900 dark:text-white"
                autoFocus
              />
            </div>
            <button 
              onClick={handleSearchClose}
              className="text-gray-600 dark:text-gray-300 text-lg font-medium"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Categories */}
        <div className="bg-white dark:bg-gray-800 px-4 pb-4">
          <div className="flex gap-3 overflow-x-auto pb-2">
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-full whitespace-nowrap transition-all duration-200 border ${
                  selectedCategory === category.id
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 shadow-sm'
                    : 'border-gray-200/60 dark:border-gray-600/40 bg-transparent text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-500 hover:bg-gray-50/50 dark:hover:bg-gray-700/30'
                }`}
              >
                <span className="text-base">{category.icon}</span>
                <span className="text-sm font-medium">{category.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Search Results */}
        <div className="p-4">
          {searchTerm || selectedCategory !== 'todas' ? (
            filteredLessons.length > 0 ? (
              <div className="space-y-4">
                {filteredLessons.slice().reverse().map((lesson) => (
                  <LessonCard key={lesson.id} lesson={lesson} />
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  Pesquisar Lições
                </h3>
                <p className="text-gray-600 dark:text-gray-300 text-center max-w-sm mx-auto">
                  Digite o nome da lição, descrição ou nível de dificuldade para encontrar o que você procura
                </p>
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-4">
                  Ou use as categorias acima para filtrar por tipo de conteúdo
                </p>
              </div>
            )
          ) : (
            <div className="text-center py-16">
              <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Pesquisar Lições
              </h3>
              <p className="text-gray-600 dark:text-gray-300 text-center max-w-sm mx-auto">
                Digite o nome da lição, descrição ou nível de dificuldade para encontrar o que você procura
              </p>
              <p className="text-gray-500 dark:text-gray-400 text-sm mt-4">
                Ou use as categorias acima para filtrar por tipo de conteúdo
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-600 to-indigo-700">
      <div className="min-h-screen bg-gray-50/95 dark:bg-gray-900/95">
        <div className="max-w-md mx-auto">
          {/* Header */}
          <div className="bg-gradient-to-br from-blue-700 via-blue-600 to-purple-700 px-6 pt-12 pb-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                  <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
                    <span className="text-blue-600 font-bold text-lg">⚡</span>
                  </div>
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-white">Welcome back,</h1>
                  <p className="text-blue-100 text-sm">Continue aprendendo inglês</p>
                </div>
              </div>
              <button 
                onClick={handleSearchFocus}
                className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm"
              >
                <Search className="w-5 h-5 text-white" />
              </button>
            </div>

            {/* Continue Lesson Card ou Progress Card */}
            {hasCurrentProgress && currentLessonData ? (
              <div className="bg-white rounded-2xl p-5 shadow-xl">
                <div className="mb-4">
                  <p className="text-gray-600 text-sm">Continue de onde você parou</p>
                </div>
                
                <div className="mb-4">
                  <h4 className="text-gray-900 font-semibold text-base mb-2 line-clamp-2">
                    {currentLessonData.title}
                  </h4>
                  <div className="flex items-center gap-2 text-gray-600 text-sm">
                    <span className="font-medium">
                      {currentLessonData.segment} de {currentLessonData.totalSegments}
                    </span>
                    <span className="text-gray-400">•</span>
                    <span className="text-gray-500">
                      {Math.floor((currentProgress?.time_spent_seconds || 0) / 60)}min restantes
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mb-5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-blue-600 text-sm font-bold">{currentLessonData.progress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div 
                      className="bg-gradient-to-r from-blue-500 to-blue-600 h-2.5 rounded-full transition-all duration-500"
                      style={{ width: `${currentLessonData.progress}%` }}
                    />
                  </div>
                </div>

                <button 
                  onClick={handleContinueLesson}
                  className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 hover:from-blue-700 hover:to-blue-800 transition-all shadow-lg"
                >
                  <Play className="w-5 h-5" />
                  Continuar Lição
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-2xl p-5 shadow-xl">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-gray-600 text-sm">Suas conquistas de hoje</p>
                  </div>
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <Trophy className="w-5 h-5 text-blue-600" />
                  </div>
                </div>
                
                <div className="space-y-4 mb-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                        <Target className="w-4 h-4 text-green-600" />
                      </div>
                      <span className="text-gray-700 text-sm font-medium">Lições Concluídas</span>
                    </div>
                    <span className="text-gray-900 font-bold text-lg">{statistics?.lessonsCompleted || 0}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                        <Clock className="w-4 h-4 text-purple-600" />
                      </div>
                      <span className="text-gray-700 text-sm font-medium">Tempo Estudado</span>
                    </div>
                    <span className="text-gray-900 font-bold text-lg">{statistics?.totalStudyTime || '0min'}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                        <span className="text-orange-500 text-lg">🔥</span>
                      </div>
                      <span className="text-gray-700 text-sm font-medium">Sequência</span>
                    </div>
                    <span className="text-gray-900 font-bold text-lg">{statistics?.currentStreak || 0} dias</span>
                  </div>
                </div>

                <button 
                  onClick={() => navigate('/lessons')}
                  className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 hover:from-blue-700 hover:to-blue-800 transition-all shadow-lg"
                >
                  <BookOpen className="w-5 h-5" />
                  Escolher Lição
                </button>
              </div>
            )}
          </div>

          {/* Lessons Section */}
          <div className="px-4 py-6">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Lições Mais Recentes
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mt-1">
                Descubra as lições mais novas e pratique inglês
              </p>
            </div>

            <div className="space-y-4">
              {allLessons.slice().reverse().map((lesson) => (
                <LessonCard key={lesson.id} lesson={lesson} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home; 