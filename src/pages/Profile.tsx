import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { User, Trophy, Clock, Target, Settings, Star, Calendar, BarChart3, Headphones, LogOut } from 'lucide-react';
import { MagicCard } from '../components/ui/magic-card';
import { ShimmerButton } from '../components/ui/shimmer-button';
import { useAuth } from '../contexts/AuthContext';
import { useUserStatistics } from '../hooks/useUserStatistics';
import { useUserProfileSettings } from '../hooks/useUserProfileSettings';

const Profile: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, signOut } = useAuth();
  const { statistics, weeklyChart, loading } = useUserStatistics();
  const { settings: profileSettings, getDisplayName } = useUserProfileSettings();

  const userStats = [
    { 
      label: t('profile.lessonsCompleted'), 
      value: loading ? '...' : statistics?.lessonsCompleted.toString() || '0', 
      icon: <Trophy className="w-5 h-5" />, 
      color: 'text-orange-600' 
    },
    { 
      label: t('profile.totalTime'), 
      value: loading ? '...' : statistics?.totalStudyTime || '0m', 
      icon: <Clock className="w-5 h-5" />, 
      color: 'text-blue-600' 
    },
    { 
      label: t('profile.currentStreak'), 
      value: loading ? '...' : `${statistics?.currentStreak || 0} ${t('profile.days')}`, 
      icon: <Target className="w-5 h-5" />, 
      color: 'text-green-600' 
    },
    { 
      label: t('profile.totalXP'), 
      value: loading ? '...' : statistics?.totalXP.toLocaleString() || '0', 
      icon: <Star className="w-5 h-5" />, 
      color: 'text-purple-600' 
    },
  ];

  // Usar dados reais do banco ou dados padrão se ainda não carregou
  const weeklyProgress = weeklyChart.length > 0 ? weeklyChart.map(day => ({
    day: day.dayName,
    minutes: day.minutesStudied,
    completed: day.isCompleted
  })) : [
    { day: 'Dom', minutes: 0, completed: false },
    { day: 'Seg', minutes: 0, completed: false },
    { day: 'Ter', minutes: 0, completed: false },
    { day: 'Qua', minutes: 0, completed: false },
    { day: 'Qui', minutes: 0, completed: false },
    { day: 'Sex', minutes: 0, completed: false },
    { day: 'Sáb', minutes: 0, completed: false },
  ];

  // Calcular porcentagem da meta semanal (5 de 7 dias com atividade)
  const completedDays = weeklyProgress.filter(day => day.completed).length;
  const weeklyCompletionPercentage = Math.round((completedDays / 7) * 100);

  const handleLogout = async () => {
    await signOut();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100 dark:from-gray-900 dark:via-blue-900 dark:to-indigo-900">
      {/* Profile Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-12 text-white">
        <div className="absolute inset-0 bg-black/10 backdrop-blur-sm"></div>
        <div className="relative z-10 text-center">
          <div className="mb-6">
            <div className="w-24 h-24 mx-auto bg-white/20 rounded-full flex items-center justify-center backdrop-blur-md border border-white/30">
              <User className="w-12 h-12 text-white" />
            </div>
          </div>
          
          <h1 className="text-2xl font-bold mb-2">
            {getDisplayName()}
          </h1>
          <p className="text-blue-100 mb-1">{profileSettings?.userLevelTitle || 'Estudante Iniciante'}</p>
          <p className="text-sm text-blue-200">{user?.email}</p>
          
          <div className="mt-6 flex items-center justify-center gap-2">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4].map((star) => (
                <Star key={star} className="w-4 h-4 text-yellow-300 fill-current" />
              ))}
              <Star className="w-4 h-4 text-gray-300" />
            </div>
            <span className="text-sm text-blue-100 ml-2">Nível 4</span>
          </div>
        </div>
      </div>

      {/* Statistics Grid */}
      <div className="px-6 py-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
          {t('profile.statistics')}
        </h2>
        
        <div className="grid grid-cols-2 gap-4">
          {userStats.map((stat, index) => (
            <MagicCard key={index} className="p-6 text-center h-full flex flex-col justify-center">
              <div className={`${stat.color} mb-3 flex justify-center`}>
                {stat.icon}
              </div>
              <div className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                {stat.value}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-300 leading-tight">
                {stat.label}
              </div>
            </MagicCard>
          ))}
        </div>
      </div>

      {/* Weekly Progress */}
      <div className="px-6 py-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg">
            <BarChart3 className="w-5 h-5 text-white" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">
            {t('profile.weeklyProgress')}
          </h3>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
          {/* Header with streak */}
          <div className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-lg font-semibold mb-1">{t('profile.thisWeek')}</h4>
                <p className="text-indigo-100 text-sm">{t('profile.keepItUp')}</p>
              </div>
              <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-4 py-2">
                <svg className="w-5 h-5 text-orange-300" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.214.33-.403.713-.57 1.116-.334.804-.614 1.768-.84 2.734a31.365 31.365 0 00-.613 3.58 2.64 2.64 0 01-.945-1.067c-.328-.68-.398-1.534-.398-2.654A1 1 0 005.05 6.05 6.981 6.981 0 003 11a7 7 0 1011.95-4.95c-.592-.591-.98-.985-1.348-1.467-.363-.476-.724-1.063-1.207-2.03zM12.12 15.12A3 3 0 017 13s.879.5 2.5.5c0-1 .5-4 1.25-4.5.5 1 .786 1.293 1.371 1.879A2.99 2.99 0 0113 13a2.99 2.99 0 01-.879 2.121z" clipRule="evenodd"/>
                </svg>
                <span className="font-bold">
                  {loading ? '...' : statistics?.currentStreak || 0}
                </span>
                <span className="text-sm">{t('profile.streak')}</span>
              </div>
            </div>
          </div>

          {/* Weekly progress visualization */}
          <div className="p-6">
            <div className="grid grid-cols-7 gap-3 mb-6">
              {weeklyProgress.map((day, index) => (
                <div key={index} className="flex flex-col items-center group">
                  <div className="mb-3 relative">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 ${
                      day.completed 
                        ? 'bg-gradient-to-br from-emerald-400 to-green-500 shadow-lg shadow-green-500/30' 
                        : 'bg-gray-100 dark:bg-gray-700 border-2 border-dashed border-gray-300 dark:border-gray-600'
                    }`}>
                      {day.completed ? (
                        <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                        </svg>
                      ) : (
                        <div className="w-3 h-3 bg-gray-400 dark:bg-gray-500 rounded-full"></div>
                      )}
                    </div>
                    {day.completed && (
                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-400 rounded-full flex items-center justify-center">
                        <span className="text-xs">✨</span>
                      </div>
                    )}
                  </div>
                  <div className="text-center">
                    <div className={`text-sm font-medium mb-1 ${
                      day.completed ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'
                    }`}>
                      {day.day}
                    </div>
                    {day.minutes > 0 && (
                      <div className="text-xs text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-full">
                        {day.minutes}min
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Progress summary */}
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl p-4 border border-blue-100 dark:border-blue-800">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                    <Calendar className="w-4 h-4 text-white" />
                  </div>
                  <span className="font-medium text-gray-700 dark:text-gray-300">{t('profile.weeklyGoal')}</span>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    {weeklyCompletionPercentage}%
                  </div>
                </div>
              </div>
              
              <div className="relative">
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                  <div 
                    className="h-3 bg-gradient-to-r from-blue-500 via-purple-500 to-green-500 rounded-full transition-all duration-1000 ease-out relative"
                      style={{ width: `${weeklyCompletionPercentage}%` }}
                  >
                    <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
                  </div>
                </div>
                <div className="mt-2 flex justify-between text-xs text-gray-500">
                    <span>{completedDays} {t('profile.daysOf')}</span>
                  <span>{t('profile.completed')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Achievement Badge */}
      <div className="px-6 py-6">
        <MagicCard className="p-6 bg-gradient-to-r from-purple-500/10 to-pink-500/10">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-br from-purple-500 to-pink-500 rounded-ios-xl text-white">
              <Headphones className="w-8 h-8" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                {t('profile.masterListener')}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {t('profile.masterListenerDesc')}
              </p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-purple-600">85%</div>
              <div className="text-xs text-gray-500">{t('profile.completed')}</div>
            </div>
          </div>
        </MagicCard>
      </div>

      {/* Action Buttons */}
      <div className="px-6 py-6 mb-20">
        <div className="space-y-4">
          <ShimmerButton
            onClick={() => navigate('/account-settings')}
            background="linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)"
            className="w-full p-4 flex items-center justify-center gap-3"
            shimmerColor="#ffffff"
          >
            <Settings className="w-5 h-5" />
            <span className="font-medium">{t('profile.accountSettings')}</span>
          </ShimmerButton>
          
          <ShimmerButton
            background="linear-gradient(135deg, #10b981 0%, #059669 100%)"
            className="w-full p-4 flex items-center justify-center gap-3"
            shimmerColor="#ffffff"
          >
            <Trophy className="w-5 h-5" />
            <span className="font-medium">{t('profile.viewAchievements')}</span>
          </ShimmerButton>

          <ShimmerButton
            onClick={handleLogout}
            background="linear-gradient(135deg, #ef4444 0%, #dc2626 100%)"
            className="w-full p-4 flex items-center justify-center gap-3"
            shimmerColor="#ffffff"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">{t('profile.logout')}</span>
          </ShimmerButton>
        </div>
      </div>
    </div>
  );
};

export default Profile;
