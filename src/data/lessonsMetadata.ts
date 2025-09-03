import { BookOpen } from 'lucide-react';

export interface LessonMetadata {
  id: number;
  title: string;
  description: string;
  duration: string;
  difficulty: string;
  completed?: boolean;
  progress: number;
  color?: string;
  videoId?: string;
  category?: string;
}

// Dados completos de todas as lições disponíveis
export const allLessonsMetadata: LessonMetadata[] = [
  {
    id: 1,
    title: "Ross and His Dad Talk About Fatherhood | Friends",
    description: "Aprenda inglês com diálogos autênticos da série Friends",
    duration: "30 seg",
    difficulty: "Intermediário",
    completed: false,
    progress: 0,
    color: "from-blue-500 to-blue-600",
    videoId: "SWBMp1kAScU",
    category: "séries"
  },
  {
    id: 2,
    title: "'OUR PRICES HAVE NEVER BEEN LOWER!' - The Office US",
    description: "Aprenda inglês com cenas engraçadas de The Office",
    duration: "32 seg",
    difficulty: "Intermediário",
    completed: false,
    progress: 0,
    color: "from-orange-500 to-orange-600",
    videoId: "1QQBB3cwNM0",
    category: "séries"
  },
  {
    id: 3,
    title: "Keanu Reeves Spills Exciting Details on John Wick: Chapter 4",
    description: "Aprenda inglês com uma entrevista divertida de Keanu Reeves",
    duration: "32 seg",
    difficulty: "Intermediário",
    completed: false,
    progress: 0,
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
    progress: 0,
    color: "from-pink-500 to-pink-600",
    videoId: "WyqtC109hxM",
    category: "storytime"
  },
  {
    id: 5,
    title: "How I Met Your Mother | Season 1 | Marriage Agency",
    description: "Aprenda inglês com diálogos rápidos e situações cômicas",
    duration: "28 seg",
    difficulty: "Avançado",
    completed: false,
    progress: 0,
    color: "from-red-500 to-red-600",
    videoId: "A58ckZiiZ_Q",
    category: "séries"
  },
  {
    id: 6,
    title: "Joe Rogan Experience #2308 - Jordan Peterson",
    description: "Aprenda inglês com conversas profundas sobre relacionamentos e casamento",
    duration: "58 seg",
    difficulty: "Avançado",
    completed: false,
    progress: 0,
    color: "from-green-500 to-green-600",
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
    progress: 0,
    color: "from-indigo-500 to-indigo-600",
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
    progress: 0,
    color: "from-yellow-500 to-yellow-600",
    videoId: "irUxaJeJRm0",
    category: "séries"
  },
  {
    id: 9,
    title: "1955 vs 2025, who actually had it better?",
    description: "Aprenda inglês com discussões sobre economia e prosperidade",
    duration: "35 seg",
    difficulty: "Avançado",
    completed: false,
    progress: 0,
    color: "from-teal-500 to-teal-600",
    videoId: "J4qqIJ312zI",
    category: "aprendizado"
  },
  {
    id: 10,
    title: "I'm Broke, What Business Do I Start?",
    description: "Aprenda inglês com dicas de empreendedorismo e desenvolvimento profissional",
    duration: "33 seg",
    difficulty: "Avançado",
    completed: false,
    progress: 0,
    color: "from-violet-500 to-violet-600",
    videoId: "nIk3DedjxJM",
    category: "aprendizado"
  },
  {
    id: 11,
    title: "Examining which careers are most at-risk for AI impacts",
    description: "Aprenda inglês com discussões sobre IA e impactos no mercado de trabalho",
    duration: "41 seg",
    difficulty: "Avançado",
    completed: false,
    progress: 0,
    color: "from-cyan-500 to-cyan-600",
    videoId: "6GaWpvH7k6I",
    category: "aprendizado"
  },
  {
    id: 12,
    title: "What I Spend Living Alone in NYC in a week! (vlog)",
    description: "Aprenda inglês com um vlog sobre gastos e vida real em Nova York",
    duration: "46 seg",
    difficulty: "Intermediário",
    completed: false,
    progress: 0,
    color: "from-rose-500 to-rose-600",
    videoId: "5agSNGzWHAU",
    category: "vlogs"
  },
  {
    id: 13,
    title: "Understand everything but still can't speak? Watch this.",
    description: "Aprenda inglês sobre vocabulário passivo vs ativo e como melhorar sua fala",
    duration: "34 seg",
    difficulty: "Avançado",
    completed: false,
    progress: 0,
    color: "from-emerald-500 to-emerald-600",
    videoId: "kcmTr-M9GJ8",
    category: "aprendizado"
  },
  {
    id: 14,
    title: "The Steve Harvey Interview | EP. 119",
    description: "Aprenda inglês com uma entrevista sincera sobre relacionamentos e comédia",
    duration: "57 seg",
    difficulty: "Intermediário",
    completed: false,
    progress: 0,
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
    progress: 0,
    color: "from-lime-500 to-lime-600",
    videoId: "eOBoKxEcVAA",
    category: "séries"
  },
  {
    id: 16,
    title: "Megamind Discovers Metro Man Is Still Alive",
    description: "Aprenda inglês com uma cena divertida do filme Megamind",
    duration: "41 seg",
    difficulty: "Intermediário",
    completed: false,
    progress: 0,
    color: "from-sky-500 to-sky-600",
    videoId: "9e9bmbZsrbA",
    category: "filmes"
  },
  {
    id: 17,
    title: "My Productivity Strategy to Reset, Get Unstuck, and Focus on the Right Things",
    description: "Aprenda inglês com uma estratégia de produtividade para destravar e focar no que importa",
    duration: "31 seg",
    difficulty: "Intermediário",
    completed: false,
    progress: 0,
    color: "from-rose-500 to-rose-600",
    videoId: "oZDzd8jpGWc",
    category: "aprendizado"
  },
  {
    id: 18,
    title: "The Ones That Make You Laugh | Friends",
    description: "Aprenda inglês com diálogos engraçados e situações cômicas da série Friends",
    duration: "38 seg",
    difficulty: "Fácil",
    completed: false,
    progress: 0,
    color: "from-fuchsia-500 to-fuchsia-600",
    videoId: "Lhpu3GdlV3w",
    category: "séries"
  },
  {
    id: 19,
    title: "The Full Bull Pen | Brooklyn Nine-Nine",
    description: "Aprenda inglês com diálogos engraçados da série Brooklyn Nine-Nine",
    duration: "28 seg",
    difficulty: "Intermediário",
    completed: false,
    progress: 0,
    color: "from-amber-500 to-amber-600",
    videoId: "lFqqXYVdrUs",
    category: "séries"
  }
];

// Definições das categorias com emojis
export const lessonCategories = [
  { id: 'todas', name: 'Todas', emoji: '🔥', color: 'from-gray-500 to-gray-600' },
  { id: 'séries', name: 'Séries', emoji: '📺', color: 'from-blue-500 to-blue-600' },
  { id: 'entrevistas', name: 'Entrevistas', emoji: '🎤', color: 'from-purple-500 to-purple-600' },
  { id: 'aprendizado', name: 'Aprendizado', emoji: '🎓', color: 'from-green-500 to-green-600' },
  { id: 'vlogs', name: 'Vlogs', emoji: '📹', color: 'from-pink-500 to-pink-600' },
  { id: 'storytime', name: 'Storytime', emoji: '📖', color: 'from-orange-500 to-orange-600' },
  { id: 'filmes', name: 'Filmes', emoji: '🎬', color: 'from-red-500 to-red-600' }
];

// Função helper para buscar lição por ID
export const getLessonById = (id: number): LessonMetadata | undefined => {
  return allLessonsMetadata.find(lesson => lesson.id === id);
};

// Função helper para verificar se lição existe
export const lessonExists = (id: number): boolean => {
  return allLessonsMetadata.some(lesson => lesson.id === id);
}; 