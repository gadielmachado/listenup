import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, User, Languages, Award, Save, Loader2 } from 'lucide-react';
import { MagicCard } from '../components/ui/magic-card';
import { ShimmerButton } from '../components/ui/shimmer-button';
import { useUserProfileSettings } from '../hooks/useUserProfileSettings';
import { motion } from 'framer-motion';

const AccountSettings: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { settings, loading, updateSettings, getDisplayName } = useUserProfileSettings();
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  // Estados locais para os formulários
  const [formData, setFormData] = useState({
    displayName: '',
    userLevelTitle: '',
    preferredLanguage: ''
  });

  // Atualizar estados locais quando settings carregar
  React.useEffect(() => {
    if (settings) {
      setFormData({
        displayName: settings.displayName || '',
        userLevelTitle: settings.userLevelTitle,
        preferredLanguage: settings.preferredLanguage
      });
    }
  }, [settings]);

  const levelOptions = [
    { key: 'beginner', value: t('levels.beginner') },
    { key: 'basic', value: t('levels.basic') },
    { key: 'intermediate', value: t('levels.intermediate') },
    { key: 'advanced', value: t('levels.advanced') },
    { key: 'expert', value: t('levels.expert') },
    { key: 'teacherBeginner', value: t('levels.teacherBeginner') },
    { key: 'teacherExperienced', value: t('levels.teacherExperienced') },
    { key: 'teacherExpert', value: t('levels.teacherExpert') }
  ];

  const languageOptions = [
    { code: 'pt-BR', name: t('languages.pt-BR') },
    { code: 'en-US', name: t('languages.en-US') },
    { code: 'es-ES', name: t('languages.es-ES') },
    { code: 'fr-FR', name: t('languages.fr-FR') },
    { code: 'de-DE', name: t('languages.de-DE') },
    { code: 'it-IT', name: t('languages.it-IT') }
  ];

  const handleSave = async () => {
    if (!settings) return;

    try {
      setSaving(true);
      setSuccessMessage('');

      await updateSettings({
        displayName: formData.displayName || null,
        userLevelTitle: formData.userLevelTitle,
        preferredLanguage: formData.preferredLanguage
      });

      setSuccessMessage(t('accountSettings.successMessage'));
      
      // Limpar mensagem após 3 segundos
      setTimeout(() => {
        setSuccessMessage('');
      }, 3000);

    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100 dark:from-gray-900 dark:via-blue-900 dark:to-indigo-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300 text-lg font-medium">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100 dark:from-gray-900 dark:via-blue-900 dark:to-indigo-900">
      {/* Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-8 text-white">
        <div className="absolute inset-0 bg-black/10 backdrop-blur-sm"></div>
        <div className="relative z-10">
          <button
            onClick={() => navigate('/profile')}
            className="flex items-center gap-3 mb-6 p-2 rounded-ios-lg bg-white/20 backdrop-blur-md border border-white/30 transition-all hover:bg-white/30"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium">{t('accountSettings.backToProfile')}</span>
          </button>
          
          <div className="text-center">
            <div className="w-20 h-20 mx-auto mb-4 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-md border border-white/30">
              <User className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-2xl font-bold mb-2">{t('accountSettings.title')}</h1>
            <p className="text-blue-100">{t('accountSettings.subtitle')}</p>
          </div>
        </div>
      </div>

      {/* Success Message */}
      {successMessage && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-6 mt-6 p-4 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-ios-xl shadow-lg"
        >
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 bg-white/20 rounded-full flex items-center justify-center">
              <div className="w-2 h-2 bg-white rounded-full"></div>
            </div>
            <span className="font-medium">{successMessage}</span>
          </div>
        </motion.div>
      )}

      {/* Form Sections */}
      <div className="px-6 py-6 space-y-6">
        
        {/* Nome de Exibição */}
        <MagicCard className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg">
              <User className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              {t('accountSettings.displayName')}
            </h3>
          </div>
          
          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              {t('accountSettings.displayNameLabel')}
            </label>
            <input
              type="text"
              value={formData.displayName}
              onChange={(e) => handleInputChange('displayName', e.target.value)}
              placeholder={`${t('accountSettings.displayNamePlaceholder')} (ex: ${getDisplayName()})`}
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-ios-xl text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {t('accountSettings.displayNameHelp')}
            </p>
          </div>
        </MagicCard>

        {/* Nível do Usuário */}
        <MagicCard className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg">
              <Award className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              {t('accountSettings.englishLevel')}
            </h3>
          </div>
          
          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              {t('accountSettings.englishLevelLabel')}
            </label>
            <select
              value={formData.userLevelTitle}
              onChange={(e) => handleInputChange('userLevelTitle', e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-ios-xl text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            >
              {levelOptions.map((level) => (
                <option key={level.key} value={level.value}>
                  {level.value}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {t('accountSettings.englishLevelHelp')}
            </p>
          </div>
        </MagicCard>

        {/* Idioma do App */}
        <MagicCard className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-gradient-to-br from-green-500 to-teal-600 rounded-lg">
              <Languages className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              {t('accountSettings.appLanguage')}
            </h3>
          </div>
          
          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              {t('accountSettings.appLanguageLabel')}
            </label>
            <select
              value={formData.preferredLanguage}
              onChange={(e) => handleInputChange('preferredLanguage', e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-ios-xl text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            >
              {languageOptions.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {t('accountSettings.appLanguageHelp')}
            </p>
          </div>
        </MagicCard>

        {/* Account Info */}
        <MagicCard className="p-6 bg-gradient-to-r from-purple-500/5 to-pink-500/5 border border-purple-200 dark:border-purple-800">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
            {t('accountSettings.accountInfo')}
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center py-2">
              <span className="text-gray-600 dark:text-gray-300">{t('accountSettings.email')}</span>
              <span className="font-medium text-gray-900 dark:text-white">
                {settings?.email}
              </span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-gray-600 dark:text-gray-300">{t('accountSettings.memberSince')}</span>
              <span className="font-medium text-gray-900 dark:text-white">
                {settings?.memberSince ? new Date(settings.memberSince).toLocaleDateString('pt-BR') : 'N/A'}
              </span>
            </div>
          </div>
        </MagicCard>
      </div>

      {/* Save Button */}
      <div className="px-6 py-6 mb-20">
        <ShimmerButton
          onClick={handleSave}
          disabled={saving}
          background="linear-gradient(135deg, #10b981 0%, #059669 100%)"
          className="w-full p-4 flex items-center justify-center gap-3"
          shimmerColor="#ffffff"
        >
          {saving ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="font-medium">{t('common.saving')}</span>
            </>
          ) : (
            <>
              <Save className="w-5 h-5" />
              <span className="font-medium">{t('accountSettings.saveSettings')}</span>
            </>
          )}
        </ShimmerButton>
      </div>
    </div>
  );
};

export default AccountSettings;