import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

// Sistema de eventos para sincronização em tempo real
const progressUpdateEvent = new CustomEvent('progressUpdated');

export interface CurrentLessonProgress {
  id?: number;
  user_id: string;
  lesson_id: number;
  track_id: number;
  lesson_title: string;
  track_progress: number;
  total_tracks: number;
  time_spent_seconds: number;
  lesson_started_at: string;
  last_updated: string;
  created_at: string;
}

export const useCurrentLessonProgress = () => {
  const { user } = useAuth();
  const [currentProgress, setCurrentProgress] = useState<CurrentLessonProgress | null>(null);
  const [loading, setLoading] = useState(true);

  // Função para disparar evento de atualização
  const notifyProgressUpdate = useCallback(() => {
    window.dispatchEvent(progressUpdateEvent);
  }, []);

  // Buscar progresso atual da lição
  const fetchCurrentProgress = useCallback(async () => {
    if (!user?.id) {
      console.log('⚠️ Usuário não autenticado, não é possível buscar progresso');
      setLoading(false);
      return;
    }

    try {
      console.log('🔍 Buscando progresso para usuário:', user.id);
      setLoading(true);
      
      // Primeiro tenta buscar do banco de dados
      const { data, error } = await supabase
        .from('current_lesson_progress')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) {
        console.error('❌ Erro ao buscar progresso atual do banco:', error);
        // Não retorna aqui, tenta recuperar do localStorage
      }

      // Se encontrou dados no banco
      if (data) {
        setCurrentProgress(data);
        console.log('✅ Hook: Progresso carregado do banco:', data);
        
        // Atualiza o localStorage com os dados mais recentes do banco
        try {
          localStorage.setItem('current_lesson_progress', JSON.stringify(data));
        } catch (e) {
          console.warn('⚠️ Não foi possível atualizar localStorage:', e);
        }
        
        return;
      } 
      
      // Se não encontrou no banco, tenta recuperar do localStorage
      console.log('🔍 Hook: Tentando recuperar progresso do localStorage');
      try {
        const localData = localStorage.getItem('current_lesson_progress');
        if (localData) {
          const parsedData = JSON.parse(localData) as CurrentLessonProgress;
          
          // Verifica se o dado do localStorage pertence ao usuário atual
          if (parsedData.user_id === user.id) {
            console.log('🔄 Hook: Recuperando progresso do localStorage:', parsedData);
            setCurrentProgress(parsedData);
            
            // Sincroniza com o banco para garantir consistência
            const { error: syncError } = await supabase
              .from('current_lesson_progress')
              .upsert(parsedData, {
                onConflict: 'user_id',
                ignoreDuplicates: false
              });
              
            if (syncError) {
              console.warn('⚠️ Erro ao sincronizar localStorage com banco:', syncError);
            } else {
              console.log('✅ Progresso do localStorage sincronizado com banco');
            }
            
            return;
          }
        }
      } catch (localStorageError) {
        console.warn('⚠️ Erro ao recuperar do localStorage:', localStorageError);
      }
      
      // Se chegou aqui, não encontrou progresso em lugar nenhum
      console.log('🔍 Hook: Nenhum progresso encontrado no banco ou localStorage');
      setCurrentProgress(null);
      
    } catch (error) {
      console.error('❌ Erro ao buscar progresso atual:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  // Salvar ou atualizar progresso da lição atual
  const saveCurrentProgress = useCallback(async (
    lessonId: number,
    trackId: number,
    lessonTitle: string,
    trackProgress: number,
    totalTracks: number,
    timeSpentSeconds: number = 0
  ) => {
    if (!user?.id) {
      console.log('⚠️ Usuário não autenticado, não é possível salvar progresso');
      return;
    }

    try {
      console.log('💾 Salvando progresso atual:', { lessonId, trackId, lessonTitle, trackProgress, totalTracks, timeSpentSeconds });
      
      const progressData = {
        user_id: user.id,
        lesson_id: lessonId,
        track_id: trackId,
        lesson_title: lessonTitle,
        track_progress: trackProgress,
        total_tracks: totalTracks,
        time_spent_seconds: timeSpentSeconds,
        // Adicionar timestamp atualizado para garantir que o banco reconheça a mudança
        last_updated: new Date().toISOString(),
      };

      // Usar RPC para garantir que o progresso seja salvo corretamente
      const { data, error } = await supabase
        .from('current_lesson_progress')
        .upsert(progressData, {
          onConflict: 'user_id',
          ignoreDuplicates: false // Forçar atualização mesmo se os dados forem iguais
        })
        .select()
        .single();

      if (error) {
        console.error('❌ Erro ao salvar progresso atual:', error);
        throw error;
      }

      // Atualizar o estado local imediatamente para refletir a mudança
      setCurrentProgress(data);
      console.log('✅ Progresso atual salvo com sucesso:', data);
      
      // Salvar também no localStorage como backup
      try {
        localStorage.setItem('current_lesson_progress', JSON.stringify(data));
        console.log('📦 Backup de progresso salvo no localStorage');
      } catch (localStorageError) {
        console.warn('⚠️ Não foi possível salvar backup no localStorage:', localStorageError);
      }

      // NOTIFICAÇÃO IMEDIATA: Disparar evento para outras partes da aplicação
      notifyProgressUpdate();
      
    } catch (error) {
      console.error('❌ Erro ao salvar progresso atual:', error);
      // Não rethrow o erro para não quebrar a aplicação
    }
  }, [user?.id, notifyProgressUpdate]);

  // Limpar progresso atual (quando lição é completada)
  const clearCurrentProgress = useCallback(async () => {
    if (!user?.id) return;

    try {
      // Limpar no banco de dados
      const { error } = await supabase
        .from('current_lesson_progress')
        .delete()
        .eq('user_id', user.id);

      if (error) {
        console.error('❌ Erro ao limpar progresso do banco:', error);
        // Continua para tentar limpar localStorage mesmo se falhar no banco
      } else {
        console.log('✅ Progresso limpo do banco de dados');
      }

      // Limpar no localStorage
      try {
        localStorage.removeItem('current_lesson_progress');
        console.log('✅ Progresso limpo do localStorage');
      } catch (localStorageError) {
        console.warn('⚠️ Erro ao limpar localStorage:', localStorageError);
      }

      // Atualizar estado local
      setCurrentProgress(null);
      console.log('✅ Progresso limpo completamente');

      // NOTIFICAÇÃO IMEDIATA: Disparar evento para outras partes da aplicação
      notifyProgressUpdate();
      
    } catch (error) {
      console.error('❌ Erro ao limpar progresso:', error);
    }
  }, [user?.id, notifyProgressUpdate]);

  // Atualizar apenas o tempo gasto
  const updateTimeSpent = useCallback(async (additionalSeconds: number) => {
    if (!user?.id || !currentProgress) return;

    try {
      const newTimeSpent = currentProgress.time_spent_seconds + additionalSeconds;
      
      // Atualizar no banco de dados
      const { data, error } = await supabase
        .from('current_lesson_progress')
        .update({ 
          time_spent_seconds: newTimeSpent,
          last_updated: new Date().toISOString() // Forçar atualização do timestamp
        })
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) {
        console.error('❌ Erro ao atualizar tempo no banco:', error);
        
        // Se falhar no banco, atualiza pelo menos localmente
        const updatedProgress = {
          ...currentProgress,
          time_spent_seconds: newTimeSpent,
          last_updated: new Date().toISOString()
        };
        setCurrentProgress(updatedProgress);
        
        // Salvar no localStorage como fallback
        try {
          localStorage.setItem('current_lesson_progress', JSON.stringify(updatedProgress));
          console.log('📦 Tempo atualizado apenas no localStorage (fallback)');
        } catch (localStorageError) {
          console.warn('⚠️ Não foi possível salvar tempo no localStorage:', localStorageError);
        }
        
        return;
      }

      // Se teve sucesso no banco, atualiza estado e localStorage
      setCurrentProgress(data);
      
      // Atualizar também no localStorage
      try {
        localStorage.setItem('current_lesson_progress', JSON.stringify(data));
        console.log('📦 Tempo atualizado no banco e localStorage');
      } catch (localStorageError) {
        console.warn('⚠️ Não foi possível salvar tempo no localStorage:', localStorageError);
      }

      // NOTIFICAÇÃO IMEDIATA: Disparar evento para outras partes da aplicação
      notifyProgressUpdate();
      
    } catch (error) {
      console.error('❌ Erro ao atualizar tempo:', error);
    }
  }, [user?.id, currentProgress, notifyProgressUpdate]);

  // Verificar se há progresso atual
  const hasCurrentProgress = currentProgress !== null;

  // Verificar se o progresso é de uma lição específica
  const isCurrentLesson = useCallback((lessonId: number) => {
    return currentProgress?.lesson_id === lessonId;
  }, [currentProgress]);

  // Calcular porcentagem de progresso
  const getProgressPercentage = useCallback(() => {
    if (!currentProgress) return 0;
    return Math.round((currentProgress.track_progress / currentProgress.total_tracks) * 100);
  }, [currentProgress]);

  // Listener para eventos de atualização de progresso
  useEffect(() => {
    const handleProgressUpdate = () => {
      console.log('🔄 Evento de atualização de progresso recebido, buscando dados atualizados...');
      fetchCurrentProgress();
    };

    window.addEventListener('progressUpdated', handleProgressUpdate);
    
    return () => {
      window.removeEventListener('progressUpdated', handleProgressUpdate);
    };
  }, [fetchCurrentProgress]);

  useEffect(() => {
    fetchCurrentProgress();
  }, [fetchCurrentProgress]);

  return {
    currentProgress,
    loading,
    hasCurrentProgress,
    saveCurrentProgress,
    clearCurrentProgress,
    updateTimeSpent,
    isCurrentLesson,
    getProgressPercentage,
    fetchCurrentProgress,
    notifyProgressUpdate
  };
}; 