import React, { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Check, 
  X, 
  ArrowLeft,
  ArrowRight,
  Volume2,
  Headphones,
  Mic,
  Eye,
  EyeOff,
  Gauge
} from 'lucide-react';
import { MagicCard } from '../components/ui/magic-card';
import { ShimmerButton } from '../components/ui/shimmer-button';
import { lessonsData } from '../data/lessons';
import { useUserStatistics } from '../hooks/useUserStatistics';
import { useCurrentLessonProgress, CurrentLessonProgress } from '../hooks/useCurrentLessonProgress';

// Declare YouTube API types
declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

// NOVO: Interface para rastrear resposta de cada segmento
interface SegmentResponse {
  segmentId: number;
  wasCorrect: boolean; // Se eventualmente acertou (mesmo após errar)
  attempts: number; // Quantas tentativas foram feitas
  finallyCorrect: boolean; // Se acertou na última tentativa (para prosseguir)
  correctedAfterError: boolean; // Se errou primeiro mas depois corrigiu
}

const Lesson: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { saveProgress, recordLessonCompletion } = useUserStatistics();
  const { 
    currentProgress, 
    saveCurrentProgress, 
    clearCurrentProgress, 
    updateTimeSpent,
    isCurrentLesson 
  } = useCurrentLessonProgress();
  const playerRef = useRef<any>(null);
  const playerContainerRef = useRef<HTMLDivElement>(null);
  
  const [currentTrack, setCurrentTrack] = useState(0);
  const [userInput, setUserInput] = useState('');
  const [hasChecked, setHasChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [showingFeedback, setShowingFeedback] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [showCorrectAnswerBox, setShowCorrectAnswerBox] = useState(true);
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  
  // NOVO: Estados para rastrear acertos/erros reais
  const [segmentResponses, setSegmentResponses] = useState<SegmentResponse[]>([]);
  const [currentSegmentAttempts, setCurrentSegmentAttempts] = useState(0);
  const [hadErrorInSegment, setHadErrorInSegment] = useState(false); // Rastrea se houve erro neste segmento
  
  // Estados para melhor controle
  const [currentInterval, setCurrentInterval] = useState<NodeJS.Timeout | null>(null);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isSeeking, setIsSeeking] = useState(false);
  const [pauseTimeoutId, setPauseTimeoutId] = useState<NodeJS.Timeout | null>(null);
  


  // NOVO: Ref para armazenar os dados do segmento atual em reprodução
  const currentPlayingSegmentRef = useRef<typeof lessonData.tracks[0] | null>(null);
  
  // NOVO: Estado para controlar se há um segmento sendo reproduzido
  const [isPlayingSegment, setIsPlayingSegment] = useState(false);
  
  // NOVO: Ref para controlar múltiplos timeouts e garantir limpeza adequada
  const activeTimeouts = useRef<Set<NodeJS.Timeout>>(new Set());
  
  // NOVO: Unique ID para cada reprodução para evitar conflitos
  const playbackId = useRef<string>('');
  
  // NOVO: Estado para controlar a velocidade do vídeo
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  
  // Estados para rastrear progresso e tempo
  const [sessionStartTime, setSessionStartTime] = useState<number>(Date.now());
  const [trackStartTime, setTrackStartTime] = useState<number>(Date.now());
  
  // Controle de salvamento automático
  const [autoSaveInterval, setAutoSaveInterval] = useState<NodeJS.Timeout | null>(null);
  const [progressLoaded, setProgressLoaded] = useState(false);
  


  // Seleciona os dados da lição baseado no ID da URL
  const lessonData = lessonsData[Number(id) as keyof typeof lessonsData] || lessonsData[1];

  // Carregar progresso salvo quando a lição for carregada
  useEffect(() => {
    const loadProgress = async () => {
      console.log('🔍 Verificando progresso:', { 
        currentProgress, 
        lessonId: id, 
        isCurrentLesson: isCurrentLesson(Number(id)), 
        progressLoaded 
      });
      
      // Se já carregou o progresso, não faz nada
      if (progressLoaded) return;
      
      // Verifica se há progresso para esta lição
      if (currentProgress && isCurrentLesson(Number(id))) {
        console.log('🎯 PROGRESSO ENCONTRADO! Carregando progresso salvo:', currentProgress);
        console.log(`🔄 RETORNANDO PARA: Track ${currentProgress.track_progress} (Segmento ${currentProgress.track_progress + 1})`);
        
        // Garante que o track_progress é válido (dentro dos limites)
        const safeTrackProgress = Math.min(
          currentProgress.track_progress, 
          lessonData.tracks.length - 1
        );
        
        // Atualiza o track atual
        setCurrentTrack(safeTrackProgress);
        setProgressLoaded(true);
        
        // Registra o tempo de início da sessão
        setSessionStartTime(Date.now());
        setTrackStartTime(Date.now());
      } else {
        // Tenta verificar no localStorage como último recurso
        try {
          const localData = localStorage.getItem('current_lesson_progress');
          if (localData) {
            const parsedData = JSON.parse(localData) as CurrentLessonProgress;
            
            // Verifica se o dado do localStorage é para esta lição
            if (parsedData.lesson_id === Number(id)) {
              console.log('🔄 Recuperando progresso do localStorage para esta lição:', parsedData);
              
              // Garante que o track_progress é válido (dentro dos limites)
              const safeTrackProgress = Math.min(
                parsedData.track_progress, 
                lessonData.tracks.length - 1
              );
              
              // Atualiza o track atual
              setCurrentTrack(safeTrackProgress);
              setProgressLoaded(true);
              
              // Registra o tempo de início da sessão
              setSessionStartTime(Date.now());
              setTrackStartTime(Date.now());
              return;
            }
          }
        } catch (error) {
          console.warn('⚠️ Erro ao verificar localStorage:', error);
        }
        
        // Se não há progresso ou não é a lição atual, marca como carregado
        console.log('🆕 NENHUM PROGRESSO - Mantendo Track 0');
        setProgressLoaded(true);
      }
    };
    
    loadProgress();
  }, [currentProgress, id, isCurrentLesson, progressLoaded, lessonData.tracks.length]);

  const currentTrackData = lessonData.tracks[currentTrack];
  const progress = ((currentTrack + 1) / lessonData.tracks.length) * 100;

  // Salvar progresso periodicamente
  useEffect(() => {
    const interval = setInterval(() => {
      if (id) {
        const timeSpent = Math.floor((Date.now() - trackStartTime) / 1000);
        saveProgress(parseInt(id), currentTrackData.id, timeSpent);
      }
    }, 30000); // Salva a cada 30 segundos

    return () => clearInterval(interval);
  }, [id, currentTrackData.id, trackStartTime, saveProgress]);

  // Salvamento automático do progresso da lição atual
  useEffect(() => {
    const saveCurrentLessonProgress = () => {
      if (id && lessonData) {
        const timeSpent = Math.floor((Date.now() - sessionStartTime) / 1000);
        console.log(`💾 Salvamento automático: Lição ${id}, Track ${currentTrack} (Segmento ${currentTrack + 1})`);
        saveCurrentProgress(
          Number(id),
          currentTrackData.id,
          lessonData.title,
          currentTrack, // Salva o track atual (onde ele estava), não o próximo
          lessonData.tracks.length,
          timeSpent
        );
      }
    };

    // Salvar a cada 5 segundos para maior responsividade
    const interval = setInterval(saveCurrentLessonProgress, 5000);
    setAutoSaveInterval(interval);

    // Salvar imediatamente na primeira carga
    if (progressLoaded) {
      saveCurrentLessonProgress();
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [id, lessonData, sessionStartTime, saveCurrentProgress, progressLoaded, currentTrack, currentTrackData.id]);

  // Listeners para detectar quando o usuário sai da lição
  useEffect(() => {
    const handleBeforeUnload = () => {
      // Salvar progresso antes de fechar/atualizar a página
      if (id && lessonData) {
        const timeSpent = Math.floor((Date.now() - sessionStartTime) / 1000);
        console.log(`💾 Salvamento de emergência (beforeunload): Lição ${id}, Track ${currentTrack} (Segmento ${currentTrack + 1})`);
        saveCurrentProgress(
          Number(id),
          currentTrackData.id,
          lessonData.title,
          currentTrack,
          lessonData.tracks.length,
          timeSpent
        );
      }
    };

    const handleVisibilityChange = () => {
      // Salvar progresso quando a aba/app sai de foco
      if (document.hidden && id && lessonData) {
        const timeSpent = Math.floor((Date.now() - sessionStartTime) / 1000);
        console.log(`💾 Salvamento de emergência (visibilitychange): Lição ${id}, Track ${currentTrack} (Segmento ${currentTrack + 1})`);
        saveCurrentProgress(
          Number(id),
          currentTrackData.id,
          lessonData.title,
          currentTrack,
          lessonData.tracks.length,
          timeSpent
        );
      }
    };

    const handlePageHide = () => {
      // Salvar progresso quando a página for escondida (iOS Safari)
      if (id && lessonData) {
        const timeSpent = Math.floor((Date.now() - sessionStartTime) / 1000);
        console.log(`💾 Salvamento de emergência (pagehide): Lição ${id}, Track ${currentTrack} (Segmento ${currentTrack + 1})`);
        saveCurrentProgress(
          Number(id),
          currentTrackData.id,
          lessonData.title,
          currentTrack,
          lessonData.tracks.length,
          timeSpent
        );
      }
    };

    // Adicionar listeners
    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);

    // Cleanup
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [id, currentTrack, currentTrackData.id, lessonData, sessionStartTime, saveCurrentProgress]);

  // CORREÇÃO: useEffect para reproduzir automaticamente quando currentTrack muda
  useEffect(() => {
    if (isVideoReady && playerRef.current && progressLoaded) {
      // Reprodução imediata para experiência mais fluida
      console.log(`🎵 Auto-reproduzindo segmento ${currentTrack + 1} (ID: ${currentTrackData.id})`);
      playVideoSegment();
    }
  }, [currentTrack, isVideoReady, progressLoaded]);

  // Salvar progresso quando o componente for desmontado (usuário saindo da lição)
  useEffect(() => {
    return () => {
      if (id && lessonData && currentTrack < lessonData.tracks.length) {
        // Só salva se a lição não foi completada
        const timeSpent = Math.floor((Date.now() - sessionStartTime) / 1000);
        console.log(`💾 Salvamento de desmontagem: Lição ${id}, Track ${currentTrack} (Segmento ${currentTrack + 1})`);
        saveCurrentProgress(
          Number(id),
          currentTrackData.id,
          lessonData.title,
          currentTrack,
          lessonData.tracks.length,
          timeSpent
        );
      }
      
      // Cleanup de intervalos
      if (autoSaveInterval) {
        clearInterval(autoSaveInterval);
      }
    };
  }, [id, currentTrack, currentTrackData.id, lessonData, sessionStartTime, saveCurrentProgress, autoSaveInterval]);

  // Carrega a API do YouTube
  useEffect(() => {
    const loadYouTubeAPI = () => {
      if (window.YT) {
        initializePlayer();
        return;
      }

      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);

      window.onYouTubeIframeAPIReady = initializePlayer;
    };

    const initializePlayer = () => {
      if (playerContainerRef.current && !playerRef.current) {
        // Corrigir problema de origem para desenvolvimento local e mobile
        // Usar document.referrer para obter a origem real da requisição
        const currentUrl = window.location.href;
        const origin = window.location.origin;
        
        console.log('🎬 Inicializando YouTube Player com origem:', origin);
        console.log('🌐 URL atual:', currentUrl);
        
        playerRef.current = new window.YT.Player(playerContainerRef.current, {
          height: '315',
          width: '100%',
          videoId: lessonData.videoId,
          playerVars: {
            controls: 0,        // Remove controles do YouTube
            disablekb: 1,       // Desabilita teclado
            modestbranding: 1,  // Remove logo YouTube
            rel: 0,             // Remove vídeos relacionados
            showinfo: 0,        // Remove informações
            fs: 0,              // Remove fullscreen
            playsinline: 1,     // Para mobile
            iv_load_policy: 3,  // Remove anotações
            cc_load_policy: 0,  // Remove legendas
            autohide: 1,        // Auto-hide controles
            wmode: 'transparent', // Melhor compatibilidade cross-platform
            hl: 'en',           // Forçar idioma da interface para inglês
            cc_lang_pref: 'en', // Preferência de idioma das legendas para inglês
            origin: origin,     // Definir origem explicitamente
            host: origin,       // Host adicional para compatibilidade
            enablejsapi: 1      // Habilitar JavaScript API para controle total
          },
          events: {
            onReady: onPlayerReady,
            onStateChange: onPlayerStateChange
          }
        });
      }
    };

    loadYouTubeAPI();
  }, []);

  const onPlayerReady = () => {
    console.log('🎬 YouTube Player Ready');
    
    if (playerRef.current) {
      playerRef.current.setPlaybackRate(playbackSpeed);
      
      // Forçar áudio original (não dublado)
      try {
        // Tenta definir o áudio como não dublado
        const availableAudioTracks = playerRef.current.getOption('captions', 'audioTracks');
        if (availableAudioTracks && availableAudioTracks.length > 0) {
          // Procura pela trilha de áudio original (geralmente a primeira)
          const originalTrack = availableAudioTracks.find((track: any) => 
            track.languageCode === 'en' || track.languageCode === ''
          );
          if (originalTrack) {
            playerRef.current.setOption('captions', 'audioTrack', originalTrack.id);
          }
        }
        
        // Força o player a usar configurações de localização em inglês
        playerRef.current.setOption('cc', 'reload', true);
      } catch (error) {
        console.log('Não foi possível configurar a trilha de áudio:', error);
      }

      setIsVideoReady(true);
    }
  };

  const onPlayerStateChange = (event: any) => {
    console.log('🎵 Player State Change:', event.data);
    
    if (event.data === window.YT.PlayerState.PLAYING) {
      setIsPlaying(true);
      setIsBuffering(false);
      
    } else if (event.data === window.YT.PlayerState.PAUSED ||
               event.data === window.YT.PlayerState.ENDED ||
               event.data === window.YT.PlayerState.CUED) {
      setIsPlaying(false);
      setIsBuffering(false);
      
      // Limpeza mais robusta quando o vídeo para
      cleanupAllTimeouts();
      setIsPlayingSegment(false);
      currentPlayingSegmentRef.current = null;
      playbackId.current = '';
      
    } else if (event.data === window.YT.PlayerState.BUFFERING) {
      setIsBuffering(true);
    }
  };

  // Função melhorada para reproduzir segmento
  const playVideoSegment = async () => {
    if (!playerRef.current || !isVideoReady || isSeeking) return;

    setIsSeeking(true);
    setIsBuffering(true); // Mostra estado de carregamento
    
    // Limpeza completa antes de iniciar
    cleanupAllTimeouts();
    
    // Define o segmento atual e gera ID único para esta reprodução
    const segmentToPlay = currentTrackData;
    const currentPlaybackId = generatePlaybackId();
    
    currentPlayingSegmentRef.current = segmentToPlay;
    playbackId.current = currentPlaybackId;
    setIsPlayingSegment(true);

    try {
      // Força pausa antes de buscar
      playerRef.current.pauseVideo();
      
      // CORREÇÃO 1: Delay maior para Android garantir que o pause foi efetivado
      await new Promise(resolve => setTimeout(resolve, 400));


      
      // CORREÇÃO 2: Seek com allowSeekAhead=true para garantir buffer
      playerRef.current.seekTo(segmentToPlay.startTime, true);
      
      // CORREÇÃO 3: Tempo de espera maior para seek no Android
      await waitForSeek(segmentToPlay.startTime, 15000); // Aumentado de 10s para 15s

      // Verifica se ainda é a mesma reprodução
      if (playbackId.current !== currentPlaybackId) {
  
        return;
      }

      // CORREÇÃO 4: Aguarda buffer antes de iniciar reprodução

      
      // Pequeno delay adicional para garantir buffer no Android
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // CORREÇÃO 5: Verifica estado do player antes de reproduzir
      const playerState = playerRef.current.getPlayerState();
      if (playerState === window.YT.PlayerState.BUFFERING) {

        // Aguarda sair do buffering
        await new Promise(resolve => {
          const checkBuffer = () => {
            if (playerRef.current && playerRef.current.getPlayerState() !== window.YT.PlayerState.BUFFERING) {
              resolve(void 0);
            } else {
              setTimeout(checkBuffer, 100);
            }
          };
          checkBuffer();
        });
      }


      playerRef.current.playVideo();
      
      // CORREÇÃO 6: Timeout configurado com delay maior para Android
      addManagedTimeout(() => {
        if (playbackId.current === currentPlaybackId && 
            currentPlayingSegmentRef.current?.id === segmentToPlay.id) {
          startPauseTimeout(segmentToPlay, currentPlaybackId);
        } else {

        }
      }, 800); // Aumentado de 500ms para 800ms para maior estabilidade no Android

    } catch (error) {
      console.error(`[${currentPlaybackId}] Error playing video segment:`, error);
      if (playbackId.current === currentPlaybackId) {
        setIsPlayingSegment(false);
        currentPlayingSegmentRef.current = null;
        playbackId.current = '';
      }
    } finally {
      setIsSeeking(false);
      setIsBuffering(false); // Limpa estado de carregamento
    }
  };

  // Função melhorada para replay
  const replayVideoSegment = async () => {
    if (!playerRef.current || !isVideoReady || isSeeking) return;
    
    setIsSeeking(true);
    setIsBuffering(true); // Mostra estado de carregamento
    
    // Limpeza completa antes de iniciar
    cleanupAllTimeouts();
    
    // Define o segmento atual e gera ID único para esta reprodução
    const segmentToPlay = currentTrackData;
    const currentPlaybackId = generatePlaybackId();
    
    currentPlayingSegmentRef.current = segmentToPlay;
    playbackId.current = currentPlaybackId;
    setIsPlayingSegment(true);
    
    try {
      playerRef.current.pauseVideo();
      // CORREÇÃO 17: Mesmo delay maior para replay no Android
      await new Promise(resolve => setTimeout(resolve, 400));
      

      
      playerRef.current.seekTo(segmentToPlay.startTime, true);
      // CORREÇÃO 18: Mesmo timeout aumentado para replay
      await waitForSeek(segmentToPlay.startTime, 15000);

      // Verifica se ainda é a mesma reprodução
      if (playbackId.current !== currentPlaybackId) {

        return;
      }
      
      // CORREÇÃO 19: Mesmas verificações de buffer para replay

      
      // Pequeno delay adicional para garantir buffer no Android
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // Verifica estado do player antes de reproduzir
      const playerState = playerRef.current.getPlayerState();
      if (playerState === window.YT.PlayerState.BUFFERING) {

        // Aguarda sair do buffering
        await new Promise(resolve => {
          const checkBuffer = () => {
            if (playerRef.current && playerRef.current.getPlayerState() !== window.YT.PlayerState.BUFFERING) {
              resolve(void 0);
            } else {
              setTimeout(checkBuffer, 100);
            }
          };
          checkBuffer();
        });
      }


      playerRef.current.playVideo();
      
      // CORREÇÃO 20: Mesmo timeout aumentado para replay
      addManagedTimeout(() => {
        if (playbackId.current === currentPlaybackId && 
            currentPlayingSegmentRef.current?.id === segmentToPlay.id) {
          startPauseTimeout(segmentToPlay, currentPlaybackId);
        } else {

        }
      }, 800); // Mesmo delay de 800ms
      
    } catch (error) {
      console.error(`[${currentPlaybackId}] Error replaying segment:`, error);
      if (playbackId.current === currentPlaybackId) {
        setIsPlayingSegment(false);
        currentPlayingSegmentRef.current = null;
        playbackId.current = '';
      }
    } finally {
      setIsSeeking(false);
      setIsBuffering(false); // Limpa estado de carregamento
    }
  };

  // FUNÇÃO CORRIGIDA: Agora rastreia acertos/erros reais com lógica de correção
  const checkAnswer = () => {
    const correct = userInput.toLowerCase().trim() === currentTrackData.correctText.toLowerCase();
    setIsCorrect(correct);
    setHasChecked(true);
    setShowingFeedback(true);
    
    // NOVO: Incrementar tentativas do segmento atual
    const newAttempts = currentSegmentAttempts + 1;
    setCurrentSegmentAttempts(newAttempts);
    
    // NOVO: Rastrear se houve erro neste segmento
    if (!correct) {
      setHadErrorInSegment(true);
    }
    
    // NOVO: Registrar resultado desta tentativa
    console.log(`📝 Segmento ${currentTrackData.id} - Tentativa ${newAttempts}: ${correct ? 'ACERTO' : 'ERRO'}`);
    console.log(`   Houve erro anterior neste segmento: ${hadErrorInSegment}`);
    console.log(`   Texto correto: "${currentTrackData.correctText}"`);
    console.log(`   Texto digitado: "${userInput}"`);
  };

  const showCorrectAnswer = () => {
    setShowAnswer(true);
  };

  const hideAnswer = () => {
    setShowAnswer(false);
  };

  const tryAgain = () => {
    setHasChecked(false);
    setIsCorrect(null);
    setShowingFeedback(false);
    setShowAnswer(false);
    setShowCorrectAnswerBox(true);
    setUserInput('');
    // NOTA: Não resetamos currentSegmentAttempts nem hadErrorInSegment - isso mantém o rastreamento
  };

  // Função para destacar diferenças entre resposta do usuário e resposta correta
  const highlightDifferences = (correctText: string, userText: string) => {
    const correctWords = correctText.toLowerCase().split(/\s+/);
    const userWords = userText.toLowerCase().split(/\s+/);
    const originalWords = correctText.split(/\s+/);
    
    return originalWords.map((word, index) => {
      const isIncorrect = !userWords[index] || userWords[index] !== correctWords[index];
      return (
        <span
          key={index}
          className={isIncorrect ? 'underline decoration-2 decoration-green-600' : ''}
        >
          {word}{index < originalWords.length - 1 ? ' ' : ''}
        </span>
      );
    });
  };

  // Função para alterar velocidade do vídeo
  const togglePlaybackSpeed = () => {
    const speeds = [0.5, 0.75, 1, 1.25, 1.5];
    const currentIndex = speeds.indexOf(playbackSpeed);
    const nextIndex = (currentIndex + 1) % speeds.length;
    const newSpeed = speeds[nextIndex];
    
    setPlaybackSpeed(newSpeed);
    
    if (playerRef.current) {
      playerRef.current.setPlaybackRate(newSpeed);
      
      // Se há um segmento sendo reproduzido, recalcula o timeout com a nova velocidade
      if (isPlayingSegment && currentPlayingSegmentRef.current && playbackId.current) {
        const currentSegment = currentPlayingSegmentRef.current;
        const currentId = playbackId.current;
        

        
        // Limpa timeouts anteriores
        cleanupAllTimeouts();
        
        // Aguarda um pouco para a nova velocidade ser aplicada e recalcula o timeout
        addManagedTimeout(() => {
          if (currentPlayingSegmentRef.current?.id === currentSegment.id && 
              playbackId.current === currentId && 
              isPlayingSegment) {
            startPauseTimeout(currentSegment, currentId);
          } else {
  
          }
        }, 300); // 300ms para garantir que a nova velocidade foi aplicada
      }
    }
  };

  // Função para calcular XP baseado na accuracy (mesmo cálculo do banco)
  const calculateXPFromAccuracy = (accuracy: number): number => {
    if (accuracy >= 100) return 100; // XP máximo para 100%
    if (accuracy >= 80) return 75;   // XP bom para 80%+
    if (accuracy >= 60) return 50;   // XP médio para 60%+
    if (accuracy >= 40) return 25;   // XP baixo para 40%+
    return 10; // XP mínimo para menos de 40%
  };

  // FUNÇÃO CORRIGIDA: Agora registra acertos/erros reais de cada segmento
  const nextTrack = async () => {
    if (!playerRef.current) return;

    cleanupAllTimeouts();
    
    // NOVO: Registrar resultado do segmento atual antes de prosseguir
    const finallyCorrect = isCorrect === true; // Se passou, é porque acertou (ou continuou mesmo errando)
    
    // LÓGICA CORRIGIDA SEGUNDO SOLICITAÇÃO DO USUÁRIO:
    // - Se o usuário erra primeiro mas depois CORRIGE na mesma pergunta = ACERTO
    // - Se o usuário erra e PULA para próximo segmento sem tentar = ERRO
    // - Ou seja: finallyCorrect = true significa que ele acertou (mesmo que tenha errado antes)
    const correctedAfterError = hadErrorInSegment && finallyCorrect;
    const wasCorrect = finallyCorrect; // Se acertou no final, conta como acerto (mesmo que tenha errado antes)
    
    const segmentResult: SegmentResponse = {
      segmentId: currentTrackData.id,
      wasCorrect: wasCorrect, // CORRIGIDO: Acerto se eventualmente acertou
      attempts: currentSegmentAttempts,
      finallyCorrect: finallyCorrect,
      correctedAfterError: correctedAfterError
    };
    
    // Adicionar resultado aos registros
    const updatedResponses = [...segmentResponses, segmentResult];
    setSegmentResponses(updatedResponses);
    
    console.log(`📊 Segmento ${currentTrackData.id} finalizado:`, segmentResult);
    console.log(`   🎯 Resultado: ${wasCorrect ? 'ACERTO' : 'ERRO'}`);
    console.log(`   🔄 Corrigiu após erro: ${correctedAfterError ? 'SIM' : 'NÃO'}`);
    console.log(`   📝 Tentativas: ${currentSegmentAttempts}`);
    console.log(`📋 Total de respostas até agora:`, updatedResponses);
    
    // Resetar estados para próximo segmento
    setIsPlayingSegment(false);
    currentPlayingSegmentRef.current = null;
    setHasChecked(false);
    setIsCorrect(null);
    setShowingFeedback(false);
    setUserInput('');
    setShowAnswer(false);
    setShowCorrectAnswerBox(true);
    setCurrentSegmentAttempts(0); // Resetar tentativas para próximo segmento
    setHadErrorInSegment(false); // Resetar rastreamento de erro para próximo segmento

    // CORREÇÃO: Salvar progresso ANTES de incrementar o track
    const timeSpent = Math.floor((Date.now() - trackStartTime) / 1000);
    if (id) {
      await saveProgress(parseInt(id), currentTrackData.id, timeSpent);
      
      // Salvar progresso da lição atual ANTES de avançar para próximo track
      console.log(`💾 Salvando progresso: Lição ${id}, Track ${currentTrack} (Segmento ${currentTrack + 1})`);
      await saveCurrentProgress(
        Number(id),
        currentTrackData.id,
        lessonData.title,
        currentTrack, // Salva o track atual (onde ele estava), não o próximo
        lessonData.tracks.length,
        timeSpent
      );
    }

    if (currentTrack < lessonData.tracks.length - 1) {
      setCurrentTrack(currentTrack + 1);
      setTrackStartTime(Date.now());
      
      // Aguardar um pouco antes de permitir nova reprodução
      setTimeout(() => {
        console.log(`Mudou para track ${currentTrack + 1}`);
      }, 500);
    } else {
      // LIÇÃO COMPLETA - CALCULAR ESTATÍSTICAS REAIS
      console.log('🎯 Lição completada! Calculando estatísticas reais...');
      
      try {
        // CÁLCULOS CORRETOS COM BASE NOS ACERTOS REAIS
        const totalTimeSpent = Math.floor((Date.now() - sessionStartTime) / 1000);
        const totalSegments = lessonData.tracks.length;
        
        // NOVA LÓGICA: Contar acertos (incluindo correções após erro)
        const totalCorrect = updatedResponses.filter(r => r.wasCorrect).length;
        const correctionsAfterError = updatedResponses.filter(r => r.correctedAfterError).length;
        const firstTryCorrect = updatedResponses.filter(r => r.wasCorrect && !r.correctedAfterError).length;
        
        // Calcular accuracy baseada em acertos finais (incluindo correções)
        const accuracy = totalSegments > 0 ? Math.round((totalCorrect / totalSegments) * 100) : 0;
        
        // Debug das estatísticas
        console.log(`📊 ESTATÍSTICAS FINAIS (NOVA LÓGICA):`);
        console.log(`   Total de segmentos: ${totalSegments}`);
        console.log(`   ✅ Total de acertos: ${totalCorrect} (incluindo correções)`);
        console.log(`   🎯 Acertos na 1ª tentativa: ${firstTryCorrect}`);
        console.log(`   🔄 Correções após erro: ${correctionsAfterError}`);
        console.log(`   📈 Accuracy: ${accuracy}%`);
        console.log(`   💰 XP calculado localmente: ${calculateXPFromAccuracy(accuracy)}`);
        console.log(`   ⏱️ Tempo total: ${totalTimeSpent}s`);
        console.log(`   📋 Detalhes:`, updatedResponses);
        
        // Registrar conclusão no banco de dados COM DADOS REAIS
        const result = await recordLessonCompletion({
          lessonId: parseInt(id!),
          lessonTitle: lessonData.title,
          timeSpent: totalTimeSpent,
          accuracy: accuracy,
          correctAnswers: totalCorrect, // CORRIGIDO: Usar acertos incluindo correções
          totalQuestions: totalSegments,
          wordsLearned: lessonData.tracks.length * 5
        });

        console.log('✅ Conclusão registrada no banco:', result);
        console.log(`   🏦 XP retornado pelo banco: ${result?.xp_earned}`);
        console.log(`   🔧 XP fallback seria: ${calculateXPFromAccuracy(accuracy)}`);

        // Limpar progresso da lição atual
        await clearCurrentProgress();

        // Navegar para tela de conclusão com DADOS REAIS
        navigate(`/lesson/${id}/complete`, {
          state: {
            correctAnswers: totalCorrect, // CORRIGIDO: Usar acertos incluindo correções
            totalQuestions: totalSegments,
            timeSpent: totalTimeSpent,
            xpEarned: result?.xp_earned || calculateXPFromAccuracy(accuracy),
            lessonId: parseInt(id!),
            accuracy: accuracy,
            segmentDetails: updatedResponses // Passar detalhes para debug
          }
        });
      } catch (error) {
        console.error('❌ Erro ao registrar conclusão da lição:', error);
        
        // Em caso de erro, navegar apenas com dados básicos (sem localStorage)
        console.error('❌ Erro crítico ao registrar lição. Tentando navegação com dados mínimos.');
        const totalTimeSpent = Math.floor((Date.now() - sessionStartTime) / 1000);
        const totalCorrect = updatedResponses.filter(r => r.wasCorrect).length;
        const fallbackAccuracy = lessonData.tracks.length > 0 ? Math.round((totalCorrect / lessonData.tracks.length) * 100) : 0;
        
        await clearCurrentProgress();
        
        // Navegar com dados calculados localmente apenas em caso de erro crítico
        navigate(`/lesson/${id}/complete`, {
          state: {
            correctAnswers: totalCorrect,
            totalQuestions: lessonData.tracks.length,
            timeSpent: totalTimeSpent,
            xpEarned: calculateXPFromAccuracy(fallbackAccuracy),
            lessonId: parseInt(id!),
            accuracy: fallbackAccuracy,
            isErrorFallback: true // Flag para indicar que foi erro
          }
        });
      }
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'from-green-500 to-emerald-600';
      case 'medium': return 'from-orange-500 to-amber-600';
      case 'hard': return 'from-red-500 to-rose-600';
      default: return 'from-gray-500 to-slate-600';
    }
  };

  const getDifficultyLabel = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'Fácil';
      case 'medium': return 'Médio';
      case 'hard': return 'Difícil';
      default: return difficulty;
    }
  };

  // Função para limpar intervals anteriores
  const clearCurrentInterval = () => {
    if (currentInterval) {
      clearInterval(currentInterval);
      setCurrentInterval(null);
    }
  };

  // Função para limpar timeout anterior
  const clearCurrentTimeout = () => {
    if (pauseTimeoutId) {
      clearTimeout(pauseTimeoutId);
      setPauseTimeoutId(null);
    }
  };

  // NOVA: Função para limpar todos os timeouts ativos
  const cleanupAllTimeouts = () => {
    // Limpa timeout principal
    if (pauseTimeoutId) {
      clearTimeout(pauseTimeoutId);
      setPauseTimeoutId(null);
    }
    
    // Limpa todos os timeouts ativos
    activeTimeouts.current.forEach(timeout => {
      clearTimeout(timeout);
    });
    activeTimeouts.current.clear();
    
    // Limpa interval se existir
    if (currentInterval) {
      clearInterval(currentInterval);
      setCurrentInterval(null);
    }
  };

  // NOVA: Função para adicionar timeout ao controle
  const addManagedTimeout = (callback: () => void, delay: number): NodeJS.Timeout => {
    const timeout = setTimeout(() => {
      activeTimeouts.current.delete(timeout);
      callback();
    }, delay);
    
    activeTimeouts.current.add(timeout);
    return timeout;
  };

  // NOVA: Função para gerar ID único de reprodução
  const generatePlaybackId = (): string => {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  };

  // Função para aguardar o seekTo
  const waitForSeek = (targetTime: number, timeout = 10000): Promise<void> => {
    return new Promise((resolve, reject) => {
      const startTime = Date.now();
      // CORREÇÃO 11: Tolerância maior para Android (era 0.5s, agora 1s)
      const tolerance = 1.0;
      
      const checkPosition = () => {
        if (!playerRef.current) {
          reject(new Error('Player not available'));
          return;
        }

        const currentTime = playerRef.current.getCurrentTime();
        const difference = Math.abs(currentTime - targetTime);
        

        
        if (difference <= tolerance) {

          resolve();
          return;
        }

        if (Date.now() - startTime > timeout) {
          console.warn(`Seek timeout after ${timeout}ms - target: ${targetTime}s, current: ${currentTime.toFixed(1)}s`);
          // CORREÇÃO 12: Para Android, aceita posição mesmo com timeout se estiver próximo
          if (difference <= 2.0) { // Aceita diferença de até 2 segundos no Android

            resolve();
          } else {
            reject(new Error(`Seek timeout - difference: ${difference.toFixed(1)}s`));
          }
          return;
        }

        // CORREÇÃO 13: Intervalo de verificação maior para Android (era 100ms, agora 200ms)
        setTimeout(checkPosition, 200);
      };

      // CORREÇÃO 14: Delay inicial maior antes da primeira verificação
      setTimeout(checkPosition, 300);
    });
  };

  // Função robusta para controlar pausa no endTime
  const startPauseTimeout = (trackData: typeof lessonData.tracks[0], expectedPlaybackId: string) => {
    if (!playerRef.current || !trackData || playbackId.current !== expectedPlaybackId) {
      
      return;
    }

    try {
      const currentTime = playerRef.current.getCurrentTime();
      const remainingDuration = ((trackData.endTime - currentTime) / playbackSpeed) * 1000;
      
      

      if (remainingDuration <= 0) {
        // Já passou do endTime, pausa imediatamente
        
        executeSegmentEnd(trackData.id, expectedPlaybackId);
        return;
      }

      // CORREÇÃO 7: Buffer de segurança maior para Android
      const androidSafetyBuffer = 200; // 200ms de buffer para Android
      
      if (remainingDuration > androidSafetyBuffer) {
        // CORREÇÃO 8: Timeout mais conservador para Android
        const safeTimeout = Math.max(remainingDuration - androidSafetyBuffer, 150);
        
        const timeoutId = addManagedTimeout(() => {
          if (playbackId.current === expectedPlaybackId && 
              currentPlayingSegmentRef.current?.id === trackData.id &&
              playerRef.current &&
              playerRef.current.getPlayerState() === window.YT.PlayerState.PLAYING) {
            
            // CORREÇÃO 9: Verificação dupla do tempo antes de pausar
            const finalCurrentTime = playerRef.current.getCurrentTime();
            const timeUntilEnd = trackData.endTime - finalCurrentTime;
            
  
            
            // Se ainda tem tempo suficiente, reagenda com tempo menor
            if (timeUntilEnd > 0.3) { // 300ms de margem
    
              startPauseTimeout(trackData, expectedPlaybackId);
            } else {
      
              executeSegmentEnd(trackData.id, expectedPlaybackId);
            }
          } else {
    
          }
        }, safeTimeout);

        setPauseTimeoutId(timeoutId);
      } else {
        // CORREÇÃO 10: Para durações muito curtas, delay mínimo maior
  
        const immediateTimeout = addManagedTimeout(() => {
          executeSegmentEnd(trackData.id, expectedPlaybackId);
        }, 100); // Aumentado de 50ms para 100ms
        
        setPauseTimeoutId(immediateTimeout);
      }

    } catch (error) {
      console.error(`[${expectedPlaybackId}] Error setting pause timeout:`, error);
    }
  };

  // NOVA: Função para executar o fim do segmento de forma consistente
  const executeSegmentEnd = (segmentId: number, expectedPlaybackId: string) => {
    if (playbackId.current !== expectedPlaybackId) {

      return;
    }

    try {
      if (playerRef.current && playerRef.current.getPlayerState() === window.YT.PlayerState.PLAYING) {
        playerRef.current.pauseVideo();
      }
      

      
      setIsPlaying(false);
      setIsPlayingSegment(false);
      currentPlayingSegmentRef.current = null;
      playbackId.current = '';
      
      // Limpeza final
      if (pauseTimeoutId) {
        setPauseTimeoutId(null);
      }
      
    } catch (error) {
      console.error(`[${expectedPlaybackId}] Error executing segment end:`, error);
    }
  };



  // Cleanup quando componente desmonta
  useEffect(() => {
    return () => {
      cleanupAllTimeouts();
      setIsPlayingSegment(false);
      currentPlayingSegmentRef.current = null;
      playbackId.current = '';
    };
  }, []);

  // Cleanup quando muda de track
  useEffect(() => {
    // Não faz limpeza aqui pois nextTrack já gerencia tudo
    // Apenas reset do timer de track
    setTrackStartTime(Date.now());
  }, [currentTrack]);

  // Recalcula timeout quando a velocidade de reprodução muda
  useEffect(() => {
    if (playerRef.current && isPlayingSegment && currentPlayingSegmentRef.current) {
      // Só recalcula se não foi já tratado pelo togglePlaybackSpeed
      // Este effect serve como backup para mudanças externas de velocidade
  
    }
  }, [playbackSpeed, isPlayingSegment]);

  // Força scroll para o topo quando o componente carrega
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Força scroll para o topo quando muda de lição (parâmetro ID)
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100 dark:from-gray-900 dark:via-blue-900 dark:to-indigo-900">
      
      {/* Header Simples - Apenas botão voltar */}
      <div className="relative bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm px-6 py-4 border-b border-gray-200/50 dark:border-gray-700/50">
          <button
            onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-sm font-medium">Voltar</span>
          </button>
      </div>

            {/* Video Player - Tela cheia */}
      <div className="mb-6">
        {/* YouTube Video de ponta a ponta */}
        <div className="relative aspect-video bg-black">
          <div ref={playerContainerRef} className="w-full h-full"></div>
          
          {/* Overlay de buffering durante reprodução */}
          {isVideoReady && (isBuffering || isSeeking) && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white z-10">
              <div className="flex items-center gap-3 bg-black/80 px-6 py-3 rounded-lg">
                <div className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                <span className="text-sm font-medium">
                  {isSeeking ? 'Posicionando...' : 'Carregando...'}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Seção de Funcionalidades */}
      <div className="px-6 py-4">
        <MagicCard className="p-6">
          {/* Controles de vídeo - todos alinhados na mesma linha */}
          <div className="flex justify-between items-center mb-6">
          {/* Contador de segmentos */}
          <div className="flex items-center h-14">
            <div className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-3 py-2 rounded-full">
              {currentTrack + 1}/{lessonData.tracks.length}
            </div>
          </div>
          
          {/* Botões de controle centralizados */}
          <div className="flex items-center gap-4">
            <button
              onClick={replayVideoSegment}
                              disabled={!isVideoReady || isSeeking || isBuffering}
              className="w-12 h-12 flex items-center justify-center bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-full transition-all duration-200 transform hover:scale-105 active:scale-95"
            >
              {(isSeeking || isBuffering) ? (
                <div className="w-4 h-4 border-2 border-gray-400 border-t-gray-700 rounded-full animate-spin"></div>
              ) : (
                <RotateCcw className="w-5 h-5 text-gray-700" />
              )}
            </button>
            
            <button
              onClick={playVideoSegment}
                              disabled={!isVideoReady || isSeeking || isPlaying || isBuffering}
              className="w-14 h-14 flex items-center justify-center bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-full transition-all duration-200 transform hover:scale-105 active:scale-95 shadow-lg text-white"
            >
              {(isSeeking || isBuffering) ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : isPlaying ? (
                <Pause className="w-6 h-6" />
              ) : (
                <Play className="w-6 h-6 ml-1" />
              )}
            </button>
          </div>
          
          {/* Botão de velocidade */}
          <div className="flex items-center h-14">
            <button
              onClick={togglePlaybackSpeed}
              className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 px-3 py-2 rounded-full transition-all duration-200"
            >
              <Gauge className="w-3 h-3" />
              <span>{playbackSpeed}x</span>
            </button>
          </div>
        </div>

        {/* Input Section - Container fixo para evitar mudanças de layout */}
        <div className="space-y-2 max-w-2xl mx-auto">
          <div className="relative">
            <Mic className="absolute left-3 top-4 text-gray-400 w-5 h-5" />
            <textarea
              placeholder="Digite o que você ouviu..."
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              disabled={hasChecked && isCorrect}
              rows={2}
              className={`w-full pl-11 pr-4 py-4 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:outline-none transition-colors duration-200 text-center text-lg resize-none ${
                hasChecked && isCorrect ? 'opacity-50' : ''
              } ${showAnswer ? 'bg-yellow-50 border-yellow-300' : ''}`}
              style={{
                height: '80px',
                minHeight: '80px',
                maxHeight: '80px'
              }}
              onFocus={(e) => {
                // Evita scroll automático no foco do textarea
                e.preventDefault();
              }}
            />
          </div>

          {/* Container para botões */}
          <div className="space-y-3">
            {!isCorrect && (
              <>
                {/* Botão principal - Verificar Resposta */}
                <ShimmerButton
                  onClick={checkAnswer}
                  disabled={!userInput.trim() || showAnswer}
                  background="linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)"
                  className="w-full p-4 flex items-center justify-center gap-3 disabled:opacity-50"
                  shimmerColor="#ffffff"
                >
                  <Check className="w-5 h-5" />
                  <span className="font-medium">
                    {hasChecked && !isCorrect ? 'Tentar Novamente' : 'Verificar Resposta'}
                  </span>
                </ShimmerButton>
                
                {/* Botão secundário - Mostrar/Ocultar resposta */}
                {!hasChecked && (
                  <>
                    {!showAnswer ? (
                      <button
                        onClick={showCorrectAnswer}
                        className="w-full py-3 px-4 bg-transparent border-2 border-gray-300 hover:border-amber-400 hover:bg-amber-50 text-gray-600 hover:text-amber-700 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 text-sm font-medium"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Mostrar resposta</span>
                      </button>
                    ) : (
                      <button
                        onClick={hideAnswer}
                        className="w-full py-3 px-4 bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-700 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 text-sm font-medium"
                      >
                        <EyeOff className="w-4 h-4" />
                        <span>Ocultar resposta</span>
                      </button>
                    )}
                  </>
                )}
              </>
            )}
          </div>

          {/* Container para resposta revelada - apenas antes de verificar */}
          {showAnswer && !hasChecked && (
            <div className="mt-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
              <div className="flex items-center gap-2 text-amber-800 mb-3">
                <Eye className="w-4 h-4" />
                <span className="font-medium text-sm">Resposta revelada</span>
              </div>
              <div className="space-y-3">
                <div className="p-3 bg-white rounded-lg border border-amber-300">
                  <p className="text-gray-800 font-medium text-center break-words">
                    {currentTrackData.correctText}
                  </p>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg border border-blue-300">
                  <p className="text-blue-800 text-sm text-center break-words">
                    <span className="font-medium">Tradução:</span> {currentTrackData.translation}
                  </p>
                </div>
              </div>
              <p className="text-xs text-amber-700 mt-2 text-center">
                Digite a resposta em inglês acima para praticar
              </p>
            </div>
          )}

          {/* Container para feedback - apenas quando há feedback */}
          {hasChecked && (
            <div className="mt-3 space-y-3">
              {/* Feedback para respostas corretas */}
              {isCorrect ? (
                <div className="p-6 rounded-xl text-center bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200">
                  <div className="flex items-center justify-center mb-3">
                    <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                      <Check className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  <h3 className="text-xl font-bold mb-2 text-green-800">
                    Excelente!
                  </h3>
                  <p className="text-sm text-green-700">
                    Você entendeu perfeitamente o vídeo!
                  </p>
                </div>
              ) : (
                /* Feedback para respostas incorretas - mostrar o que o usuário escreveu errado */
                <div className="p-4 rounded-xl text-center bg-gradient-to-r from-red-50 to-rose-50 border border-red-200">
                  <div className="flex items-center justify-center mb-2 gap-2">
                    <X className="w-4 h-4 text-red-500" />
                    <p className="text-xs text-red-500 font-medium">Quase lá!</p>
                  </div>
                  <div className="text-sm font-medium text-red-700 bg-red-100 p-2 rounded-lg border border-red-200 break-words">
                    "{userInput || '(vazio)'}"
                  </div>
                </div>
              )}

              {/* Text Comparison - Resposta correta controlada */}
              {showCorrectAnswerBox && (
                <MagicCard className="p-4 bg-gray-50/50">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-gray-800 text-center text-sm flex-1">Resposta Correta</h4>
                    {hasChecked && !isCorrect && (
                      <button
                        onClick={() => setShowCorrectAnswerBox(false)}
                        className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        <EyeOff className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                    <div className="font-medium text-green-700 mb-2 text-center text-base break-words">
                      {hasChecked && !isCorrect ? 
                        highlightDifferences(currentTrackData.correctText, userInput) : 
                        currentTrackData.correctText
                      }
                    </div>
                    <div className="text-xs text-green-600 text-center break-words">
                      <span className="font-medium">Tradução:</span> {currentTrackData.translation}
                    </div>
                  </div>
                </MagicCard>
              )}

              {/* Botão para mostrar resposta correta novamente (quando foi ocultada) */}
              {!showCorrectAnswerBox && hasChecked && !isCorrect && (
                <button
                  onClick={() => setShowCorrectAnswerBox(true)}
                  className="w-full py-3 px-4 bg-transparent border-2 border-green-300 hover:border-green-400 hover:bg-green-50 text-green-600 hover:text-green-700 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 text-sm font-medium"
                >
                  <Eye className="w-4 h-4" />
                  <span>Mostrar resposta correta</span>
                </button>
              )}

              {/* Botões de ação após feedback */}
              <div className="space-y-3">
                {/* Botão principal - Próximo/Finalizar */}
                <ShimmerButton
                  onClick={nextTrack}
                  background={isCorrect 
                    ? "linear-gradient(135deg, #10b981 0%, #059669 100%)" 
                    : "linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)"
                  }
                  className="w-full p-4 flex items-center justify-center gap-3"
                  shimmerColor="#ffffff"
                >
                  {currentTrack < lessonData.tracks.length - 1 ? (
                    <>
                      <span className="font-medium">Próximo Segmento</span>
                      <ArrowRight className="w-5 h-5" />
                    </>
                  ) : (
                    <>
                      <span className="font-medium">Finalizar Lição</span>
                      <Check className="w-5 h-5" />
                    </>
                  )}
                </ShimmerButton>
                
                {/* Botão secundário - Tentar Novamente (apenas se errou) */}
                {!isCorrect && (
                  <button
                    onClick={tryAgain}
                    className="w-full py-3 px-4 bg-transparent border-2 border-blue-300 hover:border-blue-400 hover:bg-blue-50 text-blue-600 hover:text-blue-700 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 text-sm font-medium"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Tentar Novamente</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
        </MagicCard>
      </div>
    </div>
  );
};

export default Lesson;
