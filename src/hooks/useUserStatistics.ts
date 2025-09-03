import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export interface UserStatistics {
  lessonsCompleted: number;
  totalStudyTime: string;
  currentStreak: number;
  totalXP: number;
  currentLevel: number;
  averageAccuracy: number;
  totalSessions: number;
}

export interface DailyProgress {
  date: string;
  dailyGoalPoints: number;
  pointsEarned: number;
  lessonsCompleted: number;
  studyTimeSeconds: number;
  completionPercentage: number;
  isGoalAchieved: boolean;
}

export interface WeeklyStatistics {
  totalLessons: number;
  totalTimeFormatted: string;
  totalPoints: number;
  averageDailyCompletion: number;
  daysWithActivity: number;
}

export interface WeeklyProgressChart {
  dayName: string;
  dayDate: string;
  minutesStudied: number;
  isCompleted: boolean;
  completionPercentage: number;
}

export interface LessonCompletionData {
  lessonId: number;
  lessonTitle: string;
  timeSpent: number;
  accuracy: number;
  correctAnswers: number;
  totalQuestions: number;
  wordsLearned: number;
}

export const useUserStatistics = () => {
  const { user } = useAuth();
  const [statistics, setStatistics] = useState<UserStatistics | null>(null);
  const [dailyProgress, setDailyProgress] = useState<DailyProgress | null>(null);
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStatistics | null>(null);
  const [weeklyChart, setWeeklyChart] = useState<WeeklyProgressChart[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Função principal para buscar todas as estatísticas
  const fetchAllStatistics = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Buscar estatísticas do usuário usando a nova função
      const { data: userStats, error: userStatsError } = await supabase
        .rpc('get_user_statistics');

      if (userStatsError) {
        console.error('Erro ao buscar estatísticas do usuário:', userStatsError);
        throw userStatsError;
      }

      // Se temos dados do usuário, processar
      if (userStats && userStats.length > 0) {
        const stats = userStats[0];
        setStatistics({
          lessonsCompleted: stats.lessons_completed || 0,
          totalStudyTime: stats.total_study_time_formatted || '0m',
          currentStreak: stats.current_streak || 0,
          totalXP: stats.total_xp || 0,
          currentLevel: stats.current_level || 1,
          averageAccuracy: Math.round(stats.average_accuracy || 0),
          totalSessions: stats.total_sessions || 0
        });
      } else {
        // Dados padrão se não há estatísticas ainda
        setStatistics({
          lessonsCompleted: 0,
          totalStudyTime: '0m',
          currentStreak: 0,
          totalXP: 0,
          currentLevel: 1,
          averageAccuracy: 0,
          totalSessions: 0
        });
      }

      // Buscar progresso diário
      const { data: dailyData, error: dailyError } = await supabase
        .rpc('get_daily_progress');

      if (dailyError) {
        console.error('Erro ao buscar progresso diário:', dailyError);
      } else if (dailyData && dailyData.length > 0) {
        const daily = dailyData[0];
        setDailyProgress({
          date: daily.date,
          dailyGoalPoints: daily.daily_goal_points,
          pointsEarned: daily.points_earned,
          lessonsCompleted: daily.lessons_completed,
          studyTimeSeconds: daily.study_time_seconds,
          completionPercentage: daily.completion_percentage,
          isGoalAchieved: daily.is_goal_achieved
        });
      }

  // Buscar estatísticas semanais
      const { data: weeklyData, error: weeklyError } = await supabase
        .rpc('get_weekly_statistics');

      if (weeklyError) {
        console.error('Erro ao buscar estatísticas semanais:', weeklyError);
      } else if (weeklyData && weeklyData.length > 0) {
        const weekly = weeklyData[0];
        setWeeklyStats({
          totalLessons: weekly.total_lessons,
          totalTimeFormatted: weekly.total_time_formatted,
          totalPoints: weekly.total_points,
          averageDailyCompletion: weekly.average_daily_completion,
          daysWithActivity: weekly.days_with_activity
        });
      }

      // Buscar dados do gráfico semanal
      const { data: chartData, error: chartError } = await supabase
        .rpc('get_weekly_progress_chart');

      if (chartError) {
        console.error('Erro ao buscar gráfico semanal:', chartError);
      } else if (chartData) {
        const chartFormatted = chartData.map((day: any) => ({
          dayName: day.day_name,
          dayDate: day.day_date,
          minutesStudied: day.minutes_studied,
          isCompleted: day.is_completed,
          completionPercentage: day.completion_percentage
        }));
        setWeeklyChart(chartFormatted);
      }

    } catch (error) {
      console.error('Erro ao buscar estatísticas:', error);
      setError('Erro ao carregar estatísticas. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  // Função para registrar conclusão da lição
  const recordLessonCompletion = useCallback(async (completion: LessonCompletionData) => {
    if (!user?.id) {
      throw new Error('Usuário não autenticado');
    }

    try {
      console.log('🎯 Registrando conclusão da lição:', completion);

      const { data, error } = await supabase.rpc('record_lesson_completion_with_daily_progress', {
        p_lesson_id: completion.lessonId,
        p_lesson_title: completion.lessonTitle,
        p_total_time_seconds: completion.timeSpent,
        p_accuracy_percentage: completion.accuracy,
        p_correct_answers: completion.correctAnswers,
        p_total_questions: completion.totalQuestions,
        p_words_learned: completion.wordsLearned
      });

      if (error) {
        console.error('❌ Erro ao registrar conclusão:', error);
      throw error;
      }

      console.log('✅ Lição registrada com sucesso:', data);

      // Atualizar estatísticas após salvar
      await fetchAllStatistics();

      return data;
    } catch (error) {
      console.error('Erro ao registrar conclusão da lição:', error);
      throw error;
    }
  }, [user?.id, fetchAllStatistics]);

  // Função simplificada para salvar progresso durante a lição
  const saveProgress = useCallback(async (lessonId: number, trackId: number, timeSpent: number, accuracy?: number) => {
    if (!user?.id) return;

    try {
      console.log('💾 Salvando progresso:', { lessonId, trackId, timeSpent, accuracy });
      
      // Preparar dados do progresso
      const progressData = {
        user_id: user.id,
        lesson_id: lessonId,
        track_id: trackId,
        time_spent_seconds: timeSpent,
        accuracy_percentage: accuracy || 0,
        attempts: 1,
        last_attempt_at: new Date().toISOString()
      };

      // Salvar progresso individual do track
      const { data, error } = await supabase
        .from('user_progress')
        .upsert(progressData, {
          onConflict: 'user_id,lesson_id,track_id'
        })
        .select();

      if (error) {
        console.error('❌ Erro ao salvar progresso:', error);
        throw error;
      }

      console.log('✅ Progresso salvo com sucesso:', data);
    } catch (error) {
      console.error('❌ Erro ao salvar progresso:', error);
      // Não rethrow o erro para não quebrar a aplicação
    }
  }, [user?.id]);

  // Carregar dados iniciais
  useEffect(() => {
    fetchAllStatistics();
  }, [fetchAllStatistics]);

  // Função para atualizar dados manualmente
  const refreshStatistics = useCallback(() => {
    fetchAllStatistics();
  }, [fetchAllStatistics]);

  return {
    // Estados
    statistics,
    dailyProgress,
    weeklyStats,
    weeklyChart,
    loading,
    error,
    
    // Funções
    recordLessonCompletion,
    saveProgress,
    refreshStatistics
  };
}; 