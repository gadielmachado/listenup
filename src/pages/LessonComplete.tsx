import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { ShimmerButton } from '@/components/ui/shimmer-button';
import { NumberTicker } from '@/components/ui/number-ticker';
import { Confetti } from '@/components/ui/confetti';
import { SparklesText } from '@/components/ui/sparkles-text';
import { MagicCard } from '@/components/ui/magic-card';
import { Meteors } from '@/components/ui/meteors';
import { AnimatedGradientText } from '@/components/ui/animated-gradient-text';
import { useLessonMetadata } from '@/hooks/useLessonMetadata';

// Interface para os dados de conclusão
interface LessonCompletionData {
  correctAnswers: number;
  totalQuestions: number;
  timeSpent: number;
  xpEarned: number;
  lessonId: number;
}

const LessonComplete: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const confettiRef = React.useRef<any>(null);
  const [completionData, setCompletionData] = useState<LessonCompletionData | null>(null);

  // Função para calcular XP baseado na accuracy (mesmo cálculo da lição)
  const calculateXPFromAccuracy = (accuracy: number): number => {
    if (accuracy >= 100) return 100; // XP máximo para 100%
    if (accuracy >= 80) return 75;   // XP bom para 80%+
    if (accuracy >= 60) return 50;   // XP médio para 60%+
    if (accuracy >= 40) return 25;   // XP baixo para 40%+
    return 10; // XP mínimo para menos de 40%
  };
  
  // Carregar dados de conclusão (APENAS VIA BANCO DE DADOS)
  useEffect(() => {
    // Sistema principal: Dados do banco passados via navegação
    if (location.state && 
        location.state.correctAnswers !== undefined && 
        location.state.lessonId !== undefined) {
      console.log('📊 Carregando dados do banco via navegação:', location.state);
      const fallbackAccuracy = location.state.totalQuestions > 0 ? 
        Math.round((location.state.correctAnswers / location.state.totalQuestions) * 100) : 100;
      
      setCompletionData({
        correctAnswers: location.state.correctAnswers || 0,
        totalQuestions: location.state.totalQuestions || 0,
        timeSpent: location.state.timeSpent || 0,
        xpEarned: location.state.xpEarned || calculateXPFromAccuracy(fallbackAccuracy),
        lessonId: location.state.lessonId || 1
      });
    } else {
      // Fallback: Se não há dados na navegação, usar dados mínimos
      const lessonIdFromUrl = window.location.pathname.split('/')[2]; // lesson/:id/complete
      
      console.log('⚠️ Nenhum dado recebido via navegação. Usando dados mínimos.');
      console.log('💡 Isso pode indicar navegação direta para a URL ou erro no sistema.');
      
      // Dados mínimos para evitar crash da tela
      const defaultAccuracy = 100; // Dados padrão assumem performance perfeita
      setCompletionData({
        correctAnswers: 1,
        totalQuestions: 1,
        timeSpent: 0,
        xpEarned: calculateXPFromAccuracy(defaultAccuracy),
        lessonId: parseInt(lessonIdFromUrl || '1')
      });
    }
  }, [location.state]);

  // Buscar metadata da lição
  const { metadata } = useLessonMetadata(completionData?.lessonId || 1);
  const wordsLearned = metadata?.total_words || 50; // fallback

  // Disparar confetti quando carregar
  useEffect(() => {
    const timer = setTimeout(() => {
      confettiRef.current?.fire({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 }
      });
    }, 500);

    // Segundo disparo de confetti
    const timer2 = setTimeout(() => {
      confettiRef.current?.fire({
        particleCount: 100,
        spread: 50,
        origin: { y: 0.4 }
      });
    }, 2000);

    return () => {
      clearTimeout(timer);
      clearTimeout(timer2);
    };
  }, []);

  const handleContinue = () => {
    navigate('/');
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Se ainda não carregou os dados, mostrar loading
  if (!completionData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando resultado...</p>
        </div>
      </div>
    );
  }

  const { correctAnswers, totalQuestions, timeSpent, xpEarned } = completionData;
  const accuracy = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Meteors background effect */}
      <div className="absolute inset-0 w-full h-full">
        <Meteors number={20} />
      </div>
      
      <Confetti
        ref={confettiRef}
        className="absolute left-0 top-0 z-0 size-full"
        colors={["#FFD700", "#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", "#FFEAA7", "#DDA0DD"]}
      />
      
      <div className="w-full max-w-md mx-auto relative z-10">
        {/* Título com efeito especial */}
        <div className="text-center mb-8">
          <div className="text-7xl mb-4 animate-bounce">🏆</div>
          <SparklesText 
            className="text-4xl font-bold text-gray-800 mb-2"
            sparklesCount={12}
            colors={{ first: "#FFD700", second: "#FF6B6B" }}
          >
            Lição Completa!
          </SparklesText>
          <AnimatedGradientText className="text-lg">
            <span className="animate-pulse">✨ Parabéns! Você completou mais uma lição ✨</span>
          </AnimatedGradientText>
        </div>

        {/* Cards de estatísticas com Magic Card */}
        <div className="space-y-4 mb-8">
          {/* Card XP */}
          <MagicCard className="border-2 border-yellow-200 bg-gradient-to-r from-yellow-50 to-yellow-100 shadow-xl">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-14 h-14 bg-gradient-to-r from-yellow-400 to-yellow-500 rounded-full flex items-center justify-center shadow-lg animate-pulse">
                    <span className="text-3xl">✨</span>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-yellow-800 uppercase tracking-wider">Total XP</p>
                    <p className="text-3xl font-bold text-yellow-900">
                      +<NumberTicker value={xpEarned} />
                    </p>
                  </div>
                </div>
                <div className="text-4xl animate-spin-slow">🎖️</div>
              </div>
            </CardContent>
          </MagicCard>

          {/* Card Tempo */}
          <MagicCard className="border-2 border-blue-200 bg-gradient-to-r from-blue-50 to-blue-100 shadow-xl">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-14 h-14 bg-gradient-to-r from-blue-400 to-blue-500 rounded-full flex items-center justify-center shadow-lg animate-pulse">
                    <span className="text-3xl">⚡</span>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-blue-800 uppercase tracking-wider">Tempo</p>
                    <p className="text-3xl font-bold text-blue-900">{formatTime(timeSpent)}</p>
                  </div>
                </div>
                <div className="text-4xl animate-bounce">⏰</div>
              </div>
            </CardContent>
          </MagicCard>

          {/* Card Acertos */}
          <MagicCard className="border-2 border-green-200 bg-gradient-to-r from-green-50 to-green-100 shadow-xl">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-14 h-14 bg-gradient-to-r from-green-400 to-green-500 rounded-full flex items-center justify-center shadow-lg animate-pulse">
                    <span className="text-3xl">🎯</span>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-green-800 uppercase tracking-wider">Acertos</p>
                    <p className="text-3xl font-bold text-green-900">
                      <NumberTicker value={correctAnswers} />/{totalQuestions}
                    </p>
                    <p className="text-sm text-green-700">{accuracy}% de precisão</p>
                  </div>
                </div>
                <div className="text-4xl animate-pulse">🏅</div>
              </div>
            </CardContent>
          </MagicCard>

          {/* Card Palavras */}
          <MagicCard className="border-2 border-purple-200 bg-gradient-to-r from-purple-50 to-purple-100 shadow-xl">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-14 h-14 bg-gradient-to-r from-purple-400 to-purple-500 rounded-full flex items-center justify-center shadow-lg animate-pulse">
                    <span className="text-3xl">📚</span>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-purple-800 uppercase tracking-wider">Palavras</p>
                    <p className="text-3xl font-bold text-purple-900">
                      <NumberTicker value={wordsLearned} />
                    </p>
                    <p className="text-sm text-purple-700">novas palavras aprendidas</p>
                  </div>
                </div>
                <div className="text-4xl animate-bounce">🧠</div>
              </div>
            </CardContent>
          </MagicCard>
        </div>

        {/* Seção de conquista */}
        <div className="bg-gradient-to-r from-indigo-100 to-purple-100 rounded-2xl p-6 mb-6 shadow-lg border-2 border-indigo-200">
          <div className="text-center">
            <div className="text-2xl mb-2">🌟</div>
            <h3 className="text-lg font-bold text-indigo-800 mb-1">Nova Conquista!</h3>
            <p className="text-indigo-600 text-sm">
              {accuracy >= 90 ? "Perfeccionista!" : accuracy >= 80 ? "Excelente trabalho!" : "Continue praticando!"}
            </p>
          </div>
        </div>

        {/* Botão continuar com efeito shimmer */}
        <div className="text-center mb-6">
          <ShimmerButton
            onClick={handleContinue}
            className="w-full py-4 text-lg font-bold shadow-xl"
            shimmerColor="#3b82f6"
            background="linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)"
            borderRadius="16px"
          >
            🚀 CONTINUAR JORNADA
          </ShimmerButton>
        </div>

        {/* Mensagem motivacional */}
        <div className="text-center bg-white/50 backdrop-blur-sm rounded-xl p-4 shadow-lg border border-gray-200">
          <p className="text-gray-700 text-sm font-medium">
            Continue praticando para manter sua sequência! 🔥
          </p>
          <p className="text-gray-600 text-xs mt-1">
            Cada lição te aproxima mais da fluência!
          </p>
        </div>
      </div>
    </div>
  );
};

export default LessonComplete;
