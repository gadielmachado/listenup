import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Importar arquivos de tradução
import ptBR from './locales/pt-BR.json';
import enUS from './locales/en-US.json';
import esES from './locales/es-ES.json';
import frFR from './locales/fr-FR.json';

// Recursos de tradução
const resources = {
  'pt-BR': {
    translation: ptBR
  },
  'en-US': {
    translation: enUS
  },
  'es-ES': {
    translation: esES
  },
  'fr-FR': {
    translation: frFR
  }
};

// Configuração do i18next
i18n
  .use(LanguageDetector) // Detecta idioma automaticamente
  .use(initReactI18next) // Passa o i18n para react-i18next
  .init({
    resources,
    
    // Idioma padrão se nenhum for detectado
    fallbackLng: 'pt-BR',
    
    // Idiomas suportados
    supportedLngs: ['pt-BR', 'en-US', 'es-ES', 'fr-FR'],
    
    // Configurações de detecção
    detection: {
      // Ordem de detecção: localStorage > navigator
      order: ['localStorage', 'navigator'],
      
      // Cache no localStorage
      caches: ['localStorage'],
      
      // Key para armazenar no localStorage
      lookupLocalStorage: 'listenup-language'
    },

    interpolation: {
      escapeValue: false // React já escapa por padrão
    },

    // Debug em desenvolvimento
    debug: process.env.NODE_ENV === 'development'
  });

export default i18n;