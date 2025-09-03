import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export interface LessonMetadata {
  id: number;
  lesson_id: number;
  lesson_title: string;
  total_words: number;
  total_tracks: number;
  difficulty_level: string;
  estimated_duration_minutes: number;
  created_at: string;
  updated_at: string;
}

export const useLessonMetadata = (lessonId: number) => {
  const [metadata, setMetadata] = useState<LessonMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchLessonMetadata = async () => {
      try {
        setLoading(true);
        setError(null);

        const { data, error: supabaseError } = await supabase
          .from('lesson_metadata')
          .select('*')
          .eq('lesson_id', lessonId)
          .single();

        if (supabaseError) {
          // Se não encontrar o metadata, criar dados padrão baseados no lessonsData
          console.warn('Metadata não encontrado para lição', lessonId, 'usando dados padrão');
          
          // Dados padrão baseados no ID da lição
          const defaultMetadata: LessonMetadata = {
            id: lessonId,
            lesson_id: lessonId,
            lesson_title: `Lição ${lessonId}`,
            total_words: 30 + (lessonId * 5), // Estimativa baseada no ID
            total_tracks: lessonId === 1 ? 7 : lessonId === 2 ? 11 : 8, // Baseado nos dados conhecidos
            difficulty_level: 'medium',
            estimated_duration_minutes: 10 + lessonId,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          };
          
          setMetadata(defaultMetadata);
        } else {
          setMetadata(data);
        }
      } catch (err) {
        console.error('Erro ao buscar metadata da lição:', err);
        setError('Erro ao carregar dados da lição');
      } finally {
        setLoading(false);
      }
    };

    if (lessonId) {
      fetchLessonMetadata();
    }
  }, [lessonId]);

  return { metadata, loading, error };
}; 