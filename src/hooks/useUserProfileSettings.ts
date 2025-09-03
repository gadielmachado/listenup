import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export interface UserProfileSettings {
  displayName: string | null;
  userLevelTitle: string;
  preferredLanguage: string;
  email: string;
  memberSince: string;
}

export interface UpdateProfileSettings {
  displayName?: string;
  userLevelTitle?: string;
  preferredLanguage?: string;
}

export const useUserProfileSettings = () => {
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const [settings, setSettings] = useState<UserProfileSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Função para buscar configurações do usuário
  const fetchSettings = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .rpc('get_user_profile_settings');

      if (fetchError) {
        console.error('Erro ao buscar configurações do perfil:', fetchError);
        throw fetchError;
      }

      if (data && data.length > 0) {
        const profile = data[0];
        const newSettings = {
          displayName: profile.display_name,
          userLevelTitle: profile.user_level_title,
          preferredLanguage: profile.preferred_language,
          email: profile.email,
          memberSince: profile.member_since
        };
        setSettings(newSettings);
        
        // Aplicar idioma automaticamente se diferente do atual
        if (profile.preferred_language && i18n.language !== profile.preferred_language) {
          i18n.changeLanguage(profile.preferred_language);
        }
      }
    } catch (error) {
      console.error('Erro ao carregar configurações do perfil:', error);
      setError('Erro ao carregar configurações. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  // Função para atualizar configurações
  const updateSettings = useCallback(async (updates: UpdateProfileSettings) => {
    if (!user?.id) {
      throw new Error('Usuário não autenticado');
    }

    try {
      setError(null);

      const { data, error: updateError } = await supabase
        .rpc('update_user_profile_settings', {
          p_display_name: updates.displayName || null,
          p_user_level_title: updates.userLevelTitle || null,
          p_preferred_language: updates.preferredLanguage || null
        });

      if (updateError) {
        console.error('Erro ao atualizar configurações:', updateError);
        throw updateError;
      }

      // Se idioma foi alterado, aplicar imediatamente
      if (updates.preferredLanguage && updates.preferredLanguage !== i18n.language) {
        await i18n.changeLanguage(updates.preferredLanguage);
      }

      // Atualizar estado local com os novos dados
      await fetchSettings();

      return data;
    } catch (error) {
      console.error('Erro ao atualizar configurações:', error);
      setError('Erro ao salvar configurações. Tente novamente.');
      throw error;
    }
  }, [user?.id, fetchSettings]);

  // Carregar configurações iniciais
  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  // Função para obter nome de exibição (fallback para email)
  const getDisplayName = useCallback(() => {
    if (settings?.displayName) {
      return settings.displayName;
    }
    if (settings?.email) {
      return settings.email.split('@')[0];
    }
    return 'Usuário';
  }, [settings]);

  return {
    settings,
    loading,
    error,
    updateSettings,
    refreshSettings: fetchSettings,
    getDisplayName
  };
};