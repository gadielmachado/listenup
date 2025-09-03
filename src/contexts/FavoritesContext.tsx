import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

interface FavoritesContextType {
  favorites: number[];
  addToFavorites: (lessonId: number) => Promise<void>;
  removeFromFavorites: (lessonId: number) => Promise<void>;
  isFavorite: (lessonId: number) => boolean;
  loading: boolean;
}

const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);

export const useFavorites = () => {
  const context = useContext(FavoritesContext);
  if (context === undefined) {
    throw new Error('useFavorites must be used within a FavoritesProvider');
  }
  return context;
};

export const FavoritesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [favorites, setFavorites] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);

  // Carregar favoritos do banco de dados
  const loadFavorites = async () => {
    if (!user?.id) {
      console.log('⚠️ Usuário não autenticado, não é possível carregar favoritos');
      setLoading(false);
      return;
    }

    try {
      console.log('🔍 Carregando favoritos do banco de dados para usuário:', user.id);
      
      const { data, error } = await supabase
        .from('user_favorites')
        .select('lesson_id')
        .eq('user_id', user.id);

      if (error) {
        console.error('❌ Erro ao carregar favoritos do banco:', error);
        // Em caso de erro, tenta carregar do localStorage como fallback
        const savedFavorites = localStorage.getItem('listenup-favorites');
        if (savedFavorites) {
          try {
            const parsed = JSON.parse(savedFavorites);
            setFavorites(parsed);
            console.log('📦 Favoritos carregados do localStorage como fallback:', parsed);
          } catch (parseError) {
            console.error('❌ Erro ao fazer parse dos favoritos do localStorage:', parseError);
          }
        }
      } else {
        const lessonIds = data.map(fav => fav.lesson_id);
        setFavorites(lessonIds);
        console.log('✅ Favoritos carregados do banco:', lessonIds);
        
        // Atualiza localStorage como backup
        localStorage.setItem('listenup-favorites', JSON.stringify(lessonIds));
      }
    } catch (error) {
      console.error('❌ Erro inesperado ao carregar favoritos:', error);
    } finally {
      setLoading(false);
    }
  };

  // Carregar favoritos quando usuário estiver disponível
  useEffect(() => {
    if (user) {
      loadFavorites();
    } else {
      setFavorites([]);
      setLoading(false);
    }
  }, [user]);

  const addToFavorites = async (lessonId: number) => {
    if (!user?.id) {
      console.log('⚠️ Usuário não autenticado, não é possível adicionar favorito');
      return;
    }

    console.log('➕ Adicionando lição aos favoritos:', lessonId);
    
    try {
      // Primeiro adiciona no banco de dados
      const { error } = await supabase
        .from('user_favorites')
        .insert({
          user_id: user.id,
          lesson_id: lessonId
        });

      if (error) {
        console.error('❌ Erro ao salvar favorito no banco:', error);
        return;
      }

      // Se salvou no banco com sucesso, atualiza o estado local
      setFavorites(prev => {
        if (!prev.includes(lessonId)) {
          const newFavorites = [...prev, lessonId];
          console.log('✅ Favorito adicionado com sucesso:', newFavorites);
          
          // Atualiza localStorage como backup
          localStorage.setItem('listenup-favorites', JSON.stringify(newFavorites));
          
          return newFavorites;
        }
        return prev;
      });
    } catch (error) {
      console.error('❌ Erro inesperado ao adicionar favorito:', error);
    }
  };

  const removeFromFavorites = async (lessonId: number) => {
    if (!user?.id) {
      console.log('⚠️ Usuário não autenticado, não é possível remover favorito');
      return;
    }

    console.log('➖ Removendo lição dos favoritos:', lessonId);
    
    try {
      // Primeiro remove do banco de dados
      const { error } = await supabase
        .from('user_favorites')
        .delete()
        .eq('user_id', user.id)
        .eq('lesson_id', lessonId);

      if (error) {
        console.error('❌ Erro ao remover favorito do banco:', error);
        return;
      }

      // Se removeu do banco com sucesso, atualiza o estado local
      setFavorites(prev => {
        const newFavorites = prev.filter(id => id !== lessonId);
        console.log('✅ Favorito removido com sucesso:', newFavorites);
        
        // Atualiza localStorage como backup
        localStorage.setItem('listenup-favorites', JSON.stringify(newFavorites));
        
        return newFavorites;
      });
    } catch (error) {
      console.error('❌ Erro inesperado ao remover favorito:', error);
    }
  };

  const isFavorite = (lessonId: number) => {
    return favorites.includes(lessonId);
  };

  const value = {
    favorites,
    addToFavorites,
    removeFromFavorites,
    isFavorite,
    loading,
  };

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}; 