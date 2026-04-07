import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode, useRef } from 'react';
import { Audio, AVPlaybackStatus } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Song, PlayerState } from '../types';
import { getAudioStreamUrl, BACKEND_URL } from '../lib/youtube';

interface PlayerContextType {
  playerState: PlayerState;
  recentlyPlayed: Song[];
  playSong: (song: Song, queue?: Song[]) => void;
  togglePlay: () => void;
  nextSong: () => void;
  previousSong: () => void;
  seekTo: (time: number) => void;
  setVolume: (volume: number) => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  addToQueue: (song: Song) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;
  downloadSong: (song: Song) => Promise<void>;
  isDownloaded: (songId: string) => boolean;
  showFullPlayer: boolean;
  setShowFullPlayer: (show: boolean) => void;
  setSleepTimer: (minutes: number) => void;
  clearSleepTimer: () => void;
  toggleInfiniteRadio: () => void;
  // Kept for interface compatibility — not used by WebView anymore
  youtubePlayerRef: React.RefObject<any>;
  currentVideoId: string | null;
  isYouTubeReady: boolean;
  isYouTubePlaying: boolean;
  onYouTubeReady: (duration: number) => void;
  onYouTubePlay: () => void;
  onYouTubePause: () => void;
  onYouTubeEnded: () => void;
  onYouTubeProgress: (currentTime: number, duration: number) => void;
  onYouTubeError: (error: any) => void;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export const usePlayer = () => {
  const context = useContext(PlayerContext);
  if (!context) throw new Error('usePlayer must be used within a PlayerProvider');
  return context;
};

// Demo audio fallback URLs (royalty-free)
const DEMO_AUDIO_URLS = [
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
];
const getDemoAudioUrl = (index: number) => DEMO_AUDIO_URLS[index % DEMO_AUDIO_URLS.length];

export const PlayerProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [recentlyPlayed, setRecentlyPlayed] = useState<Song[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [queue, setQueue] = useState<Song[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<'off' | 'all' | 'one'>('off');
  const [volume, setVolumeState] = useState(1);
  const [showFullPlayer, setShowFullPlayer] = useState(false);
  const [downloadedSongs, setDownloadedSongs] = useState<Song[]>([]);
  const [currentVideoId, setCurrentVideoId] = useState<string | null>(null);
  const [sleepTimerEnd, setSleepTimerEnd] = useState<number | null>(null);
  const [isInfiniteRadioOn, setIsInfiniteRadioOn] = useState(true); // Default to on like Spotify

  const youtubePlayerRef = useRef<any>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const nextSoundRef = useRef<Audio.Sound | null>(null);
  const isLoadingRef = useRef(false);
  const sleepTimerRef = useRef<NodeJS.Timeout | null>(null);
  const hasPreloadedRef = useRef(false);
  const preloadedVideoIdRef = useRef<string | null>(null);
  const audioLoadNonceRef = useRef(0);

  // ---------- Audio setup ----------
  useEffect(() => {
    const setup = async () => {
      try {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          staysActiveInBackground: true,
          playsInSilentModeIOS: true,
          shouldDuckAndroid: true,
          playThroughEarpieceAndroid: false,
        });
      } catch (e) {
        console.error('Audio setup error:', e);
      }
    };
    setup();

    const loadDownloads = async () => {
      const stored = await AsyncStorage.getItem('soundstream_downloads');
      if (stored) setDownloadedSongs(JSON.parse(stored));
    };
    loadDownloads();

    const loadRecents = async () => {
      const stored = await AsyncStorage.getItem('soundstream_recents');
      if (stored) setRecentlyPlayed(JSON.parse(stored));
    };
    loadRecents();

    return () => {
      soundRef.current?.unloadAsync();
    };
  }, []);

  // ---------- Core audio loader ----------
  const loadAndPlayAudio = useCallback(async (audioUri: string, expectedDuration?: number, retries: number = 0) => {
    try {
      audioLoadNonceRef.current += 1;
      const currentNonce = audioLoadNonceRef.current;

      if (!audioUri) return;
      if (soundRef.current) {
        soundRef.current.setOnPlaybackStatusUpdate(null); // Prevent ghost updates reaching UI
        await soundRef.current.unloadAsync().catch(() => {});
        soundRef.current = null;
      }

      setProgress(0);
      setDuration(0);
      setIsPlaying(false);

      console.log(`Loading audio (Attempt ${retries + 1}):`, audioUri.substring(0, 80));

      const { sound } = await Audio.Sound.createAsync(
        { 
          uri: audioUri,
          // CRITICAL FIX: Spoof a Desktop User-Agent so YouTube CDN doesn't block iOS AVPlayer
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36',
          }
        },
        { shouldPlay: true, volume, progressUpdateIntervalMillis: 500 },
        (status: AVPlaybackStatus) => {
          if (!status.isLoaded) {
            if (status.error) {
              console.error('AVPlayer Error loading stream:', status.error);
              
              // RESILIENCE: If AVPlayer times out (-11800 or -11819) because Python yt-dlp was slow, 
              // immediately retry. By now, backend cache is definitely hot!
              const errStr = String(status.error);
              if (retries < 1 && (errStr.includes('11800') || errStr.includes('11819'))) {
                console.warn(`AVPlayer Timed out (${errStr}). Backend should be warm now. Auto-retrying stream connection...`);
                loadAndPlayAudio(audioUri, expectedDuration, retries + 1);
                return;
              }
              setIsPlaying(false);
            }
            return;
          }
          const p = status.positionMillis / 1000;
          // EXPO AV DASH BUG FIX: AVPlayer incorrectly doubles M4A duration! We override it with YouTube's exact expectedDuration.
          const d = expectedDuration && expectedDuration > 0 ? expectedDuration : (status.durationMillis ? status.durationMillis / 1000 : 0);
          
          setProgress(d > 0 ? Math.min(p, d) : p);
          if (d > 0) setDuration(d);
          setIsPlaying(status.isPlaying);
          
          // MANUAL TAIL TRUNCATOR: Terminate early if we pass expected duration to prevent the M4A silence bug
          if (d > 0 && p) {
            const timeRemaining = d - p;
            // MANUAL TAIL TRUNCATOR: Terminate early if we pass expected duration to prevent the M4A silence bug
            if (timeRemaining <= 0.5) {
               soundRef.current?.setOnPlaybackStatusUpdate(null);
               soundRef.current?.unloadAsync().catch(() => {});
               handleSongEndedRef.current();
               return;
            }
          }

          if (status.didJustFinish && !status.isLooping) {
             // Detach listener explicitly to stop loop duplication updates
             soundRef.current?.setOnPlaybackStatusUpdate(null);
             handleSongEndedRef.current();
          }
        }
      );

      // CRITICAL RACE CONDITION FIX: 
      // If the user skipped to another song while we were waiting for AVPlayer to initialize this one 
      // (very common for 30min+ long mixes), instantly destroy this orphaned ghost stream to prevent freezing!
      if (audioLoadNonceRef.current !== currentNonce) {
         console.warn(`[AVPlayer] Safe-Terminating orphaned ghost stream (User skipped rapidly)`);
         await sound.unloadAsync().catch(() => {});
         return;
      }

      soundRef.current = sound;
      setIsPlaying(true);

      // AGGRESSIVE PREFATCH: Immediately begin preloading the next track in the queue once the current track stabilizes
      if (!hasPreloadedRef.current) {
         hasPreloadedRef.current = true;
         setTimeout(() => preloadNextSongRef.current(), 1500);
      }
    } catch (error) {
      console.error('Error loading audio via expo-av:', error);
      
      const errStr2 = String(error);
      if (retries < 1 && (errStr2.includes('11800') || errStr2.includes('11819'))) {
         console.warn(`AVPlayer Initialization failed (${errStr2}). Auto-retrying stream initialization...`);
         loadAndPlayAudio(audioUri, expectedDuration, retries + 1);
         return;
      }
      setIsPlaying(false);
    }
  }, [volume]);

  const getSafeDemoAudio = (index: number) => {
    const safeIndex = index < 0 ? 0 : index;
    return getDemoAudioUrl(safeIndex);
  };

  // ---------- Song loader — fetches direct URL from proxy and injects to AVPlayer ----------
  const loadSong = useCallback(async (song: Song, songIndex: number) => {
    if (isLoadingRef.current) return;
    isLoadingRef.current = true;

    try {
      setProgress(0);
      setDuration(0);
      setCurrentVideoId(song.videoId || null);

      if (song.videoId) {
        // ALWAYS check for local offline cache first — match by song.id (not videoId)
        const offlineRecord = downloadedSongs.find(d => d.id === song.id);
        if (offlineRecord) {
          const fileUri = offlineRecord.localUri ||
            (FileSystem.documentDirectory + `audio_${song.videoId}.m4a`);
            
          // ANTI-CORRUPTION: Verify the file actually exists and isn't a cached 500 HTML text response
          const info = await FileSystem.getInfoAsync(fileUri);
          if (info.exists && (info as any).size > 150000) {
            console.log('Playing from OFFLINE Storage (Verified):', fileUri);
            await loadAndPlayAudio(fileUri, song.duration);
            return;
          } else {
             console.warn('WIPING Corrupted Offline M4A Buffer:', fileUri);
             if (info.exists) await FileSystem.deleteAsync(fileUri, { idempotent: true }).catch(()=>{});
             // Remove from local cache array
             const updated = downloadedSongs.filter(d => d.id !== song.id);
             setDownloadedSongs(updated);
             AsyncStorage.setItem('soundstream_downloads', JSON.stringify(updated));
             // Fall through to regular HTTP streaming
          }
        }

        // Always reset preload flag dynamically when officially transitioning to ANY loaded track!
        hasPreloadedRef.current = false;

        // GAPLESS TRANSITION: If this song was preloaded, swap it in!
        if (song.videoId === preloadedVideoIdRef.current && nextSoundRef.current) {
          console.log('[Gapless] Fast-Swapping preloaded audio for seamless start!');
          if (soundRef.current) {
            soundRef.current.setOnPlaybackStatusUpdate(null);
            await soundRef.current.unloadAsync().catch(() => {});
          }
          soundRef.current = nextSoundRef.current;
          nextSoundRef.current = null; // Clean it up
          preloadedVideoIdRef.current = null;
          
          await soundRef.current.playAsync();
          
          setProgress(0);
          setDuration(0);

          // We must manually attach the status update listener to the new active sound since we bypassed loadAndPlayAudio
          soundRef.current.setOnPlaybackStatusUpdate((status: AVPlaybackStatus) => {
            if (!status.isLoaded) return;
            const p = status.positionMillis / 1000;
            const d = song.duration > 0 ? song.duration : (status.durationMillis ? status.durationMillis / 1000 : 0);
            
            setProgress(d > 0 ? Math.min(p, d) : p);
            if (d > 0) setDuration(d);
            setIsPlaying(status.isPlaying);
            
            if (d > 0 && p) {
              const timeRemaining = d - p;
              if (timeRemaining <= 0.5) {
                 soundRef.current?.setOnPlaybackStatusUpdate(null);
                 soundRef.current?.unloadAsync().catch(() => {});
                 handleSongEndedRef.current();
                 return;
              }
            }
            if (status.didJustFinish && !status.isLooping) {
               soundRef.current?.setOnPlaybackStatusUpdate(null);
               handleSongEndedRef.current();
            }
          });
          setIsPlaying(true);
          
          // AGGRESSIVE PREFATCH on gapless tracks:
          if (!hasPreloadedRef.current) {
             hasPreloadedRef.current = true;
             setTimeout(() => preloadNextSongRef.current(), 1500);
          }
          return;
        }

        console.log('Fetching audio URL for:', song.title);
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout
          
          const response = await fetch(`${BACKEND_URL}/api/audio/${song.videoId}`, {
            signal: controller.signal
          });
          
          clearTimeout(timeoutId);
          const data = await response.json();
          
          if (data.audioUrl) {
            await loadAndPlayAudio(data.audioUrl, song.duration);
            return;
          }
          throw new Error('No audioUrl in response');
        } catch (e) {
          console.warn('Backend unavailable — cannot stream song:', song.title, e);
          setIsPlaying(false);
          // Don't fallback to demo audio — just stop here
          return;
        }
      }

      // Song has no videoId at all — nothing we can do
      console.warn('Song has no videoId, skipping:', song.title);
      setIsPlaying(false);
    } finally {
      isLoadingRef.current = false;
    }
  }, [loadAndPlayAudio]);

  // ---------- handleSongEnded (via ref to avoid stale closures) ----------
  const handleSongEndedRef = useRef(() => {});

  useEffect(() => {
    handleSongEndedRef.current = async () => {
      if (repeat === 'one') {
        soundRef.current?.setPositionAsync(0).then(() => soundRef.current?.playAsync());
      } else if (currentIndex < queue.length - 1) {
        playSongAtIndexRef.current(currentIndex + 1);
      } else if (repeat === 'all' && queue.length > 0) {
        playSongAtIndexRef.current(0);
      } else if (isInfiniteRadioOn && currentSong) {
        // Infinite Radio Mode: Automatically queue related search results!
        console.log('[Radio] Queue finished. Fetching related songs context for Auto-Play...');
        try {
          const { searchSongs } = require('../lib/youtube');
          const results = await searchSongs(`${currentSong.artist} ${currentSong.title}`, 8);
          // Filter out songs already in the queue to avoid immediate duplicates
          const freshSongs = results.filter((s: Song) => !queue.some((q) => q.id === s.id));
          if (freshSongs.length > 0) {
            setQueue((prev) => [...prev, ...freshSongs]);
            // Give nature time to update the state queue array async loop before shifting
            setTimeout(() => {
              playSongAtIndexRef.current(queue.length); // Play the newly appended song
            }, 100);
          } else {
            setIsPlaying(false);
          }
        } catch (e) {
          setIsPlaying(false);
        }
      } else {
        setIsPlaying(false);
      }
    };
  }, [repeat, currentIndex, queue.length, isInfiniteRadioOn, currentSong, queue]);

  const playSongAtIndexRef = useRef((_index: number) => {});

  const playSongAtIndex = useCallback((index: number) => {
    if (index >= 0 && index < queue.length) {
      const song = queue[index];
      setCurrentIndex(index);
      setCurrentSong(song);
      loadSong(song, index);
    }
  }, [queue, loadSong]);

  useEffect(() => {
    playSongAtIndexRef.current = playSongAtIndex;
  }, [playSongAtIndex]);

  const downloadSong = useCallback(async (song: Song) => {
    if (!song.videoId) return;
    try {
      const response = await fetch(`${BACKEND_URL}/api/audio/${song.videoId}`);
      const data = await response.json();

      if (data.audioUrl) {
        const docDir = FileSystem.documentDirectory;
        let fileUri = data.audioUrl;

        if (docDir) {
          fileUri = docDir + `audio_${song.videoId}.m4a`;
          const result = await FileSystem.downloadAsync(data.audioUrl, fileUri);
          // Verify the file actually landed on disk before persisting
          const info = await FileSystem.getInfoAsync(result.uri);
          if (!info.exists) throw new Error('Downloaded file not found on disk');
          // ANTI-CORRUPTION: If file is < 150KB, it's a 500 error text, not an actual M4A audio stream
          if ((info as any).size < 150000) {
             await FileSystem.deleteAsync(result.uri, { idempotent: true });
             throw new Error('Downloaded file corrupt or backend timeout');
          }
          fileUri = result.uri; // use the exact URI expo returned
        }

        const downloads = JSON.parse(await AsyncStorage.getItem('soundstream_downloads') || '[]');
        if (!downloads.find((d: Song) => d.id === song.id)) {
          downloads.push({ ...song, downloaded: true, downloadedAt: Date.now(), localUri: fileUri });
          await AsyncStorage.setItem('soundstream_downloads', JSON.stringify(downloads));
          setDownloadedSongs(downloads);
        }
      }
    } catch (error) {
      console.error('Failed to download offline track:', error);
      throw error;
    }
  }, []);

  const isDownloaded = useCallback((songId: string) => {
    return downloadedSongs.some(d => d.id === songId);
  }, [downloadedSongs]);

  // ---------- Gapless Preloader Component ----------
  const preloadNextSongRef = useRef(() => {});

  useEffect(() => {
    preloadNextSongRef.current = async () => {
      let nextIndex = currentIndex + 1;
      if (nextIndex >= queue.length && repeat === 'all') nextIndex = 0;
      if (nextIndex >= 0 && nextIndex < queue.length) {
        const nextSong = queue[nextIndex];
        if (!nextSong.videoId) return;
        
        // Skip preloading if the song is already downloaded locally
        const offline = await isDownloaded(nextSong.id);
        if (offline) return;

        console.log('[Gapless Preload] Fetching media stream for next track:', nextSong.title);
        try {
          const response = await fetch(`${BACKEND_URL}/api/audio/${nextSong.videoId}`);
          const data = await response.json();
          if (data.audioUrl) {
             const { sound } = await Audio.Sound.createAsync(
               { uri: data.audioUrl, headers: { 'User-Agent': 'Mozilla/5.0' } },
               { shouldPlay: false } // Buffer silently
             );
             nextSoundRef.current = sound;
             preloadedVideoIdRef.current = nextSong.videoId;
             console.log('[Gapless Preload] Instantiated invisible audio buffer natively.');
          }
        } catch (e) {
          console.error('[Gapless] Failed to preload upcoming track:', e);
        }
      }
    };
  }, [currentIndex, queue, repeat, isDownloaded]);

  // ---------- Public API ----------
  const playSong = useCallback((song: Song, newQueue?: Song[]) => {
    hasPreloadedRef.current = false; // reset flag
    let songIndex = 0;

    if (newQueue && newQueue.length > 0) {
      setQueue(newQueue);
      songIndex = newQueue.findIndex(s => s.id === song.id);
      songIndex = songIndex >= 0 ? songIndex : 0;
      setCurrentIndex(songIndex);
    } else if (song.id !== currentSong?.id) {
      const existingIndex = queue.findIndex(s => s.id === song.id);
      if (existingIndex >= 0) {
        songIndex = existingIndex;
      } else {
        songIndex = queue.length;
        setQueue((prev) => [...prev, song]);
      }
      setCurrentIndex(songIndex);
    } else {
      songIndex = currentIndex;
      hasPreloadedRef.current = false;
    }

    setCurrentSong(song);
    
    // Add to Recents
    setRecentlyPlayed(prev => {
      const filtered = prev.filter(s => s.id !== song.id);
      const newRecents = [song, ...filtered].slice(0, 20);
      AsyncStorage.setItem('soundstream_recents', JSON.stringify(newRecents));
      return newRecents;
    });

    setProgress(0);
    setDuration(0);
    setShowFullPlayer(true);
    loadSong(song, songIndex);
  }, [currentSong, queue, currentIndex, loadSong]);

  const togglePlay = useCallback(async () => {
    if (!soundRef.current) return;
    try {
      const status = await soundRef.current.getStatusAsync();
      if (!status.isLoaded) return;
      if (status.isPlaying) {
        await soundRef.current.pauseAsync();
      } else {
        await soundRef.current.playAsync();
      }
    } catch (e) {
      console.error('togglePlay error:', e);
    }
  }, []);

  const playNext = useCallback(() => {
    if (shuffle) {
      const randomIndex = Math.floor(Math.random() * queue.length);
      playSongAtIndex(randomIndex);
    } else if (currentIndex < queue.length - 1) {
      playSongAtIndex(currentIndex + 1);
    } else if (repeat === 'all') {
      playSongAtIndex(0);
    }
  }, [shuffle, currentIndex, queue.length, repeat, playSongAtIndex]);

  const playPrevious = useCallback(async () => {
    if (progress > 3) {
      await soundRef.current?.setPositionAsync(0);
      setProgress(0);
    } else if (currentIndex > 0) {
      playSongAtIndex(currentIndex - 1);
    }
  }, [progress, currentIndex, playSongAtIndex]);

  const seekTo = useCallback(async (time: number) => {
    await soundRef.current?.setPositionAsync(time * 1000);
    setProgress(time);
  }, []);

  const setVolume = useCallback(async (newVolume: number) => {
    setVolumeState(newVolume);
    await soundRef.current?.setVolumeAsync(newVolume);
  }, []);

  const toggleShuffle = useCallback(() => setShuffle(prev => !prev), []);
  const toggleRepeat = useCallback(() => {
    setRepeat(prev => prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off');
  }, []);

  const addToQueue = useCallback((song: Song) => setQueue(prev => [...prev, song]), []);
  const removeFromQueue = useCallback((index: number) => setQueue(prev => prev.filter((_, i) => i !== index)), []);
  const clearQueue = useCallback(() => { setQueue([]); setCurrentIndex(-1); }, []);

  const setSleepTimer = useCallback((minutes: number) => {
    if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    const ms = minutes * 60 * 1000;
    setSleepTimerEnd(Date.now() + ms);
    sleepTimerRef.current = setTimeout(async () => {
      await soundRef.current?.pauseAsync();
      setIsPlaying(false);
      setSleepTimerEnd(null);
    }, ms);
  }, []);

  const clearSleepTimer = useCallback(() => {
    if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    setSleepTimerEnd(null);
  }, []);

  const toggleInfiniteRadio = useCallback(() => {
    setIsInfiniteRadioOn(prev => !prev);
  }, []);

  // Stub handlers — kept for interface compatibility with App.tsx
  const noop = useCallback(() => {}, []);
  const noopDuration = useCallback((_d: number) => {}, []);
  const noopProgress = useCallback((_c: number, _d: number) => {}, []);

  return (
    <PlayerContext.Provider value={{
      playerState: { currentSong, isPlaying, queue, currentIndex, progress, duration, shuffle, repeat, volume, sleepTimerEnd, isInfiniteRadioOn },
      recentlyPlayed,
      playSong,
      togglePlay,
      nextSong: playNext,
      previousSong: playPrevious,
      seekTo,
      setVolume,
      toggleShuffle,
      toggleRepeat,
      addToQueue,
      removeFromQueue,
      clearQueue,
      downloadSong,
      isDownloaded,
      showFullPlayer,
      setShowFullPlayer,
      setSleepTimer,
      clearSleepTimer,
      toggleInfiniteRadio,
      youtubePlayerRef,
      currentVideoId,
      isYouTubeReady: false,
      isYouTubePlaying: false,
      onYouTubeReady: noopDuration,
      onYouTubePlay: noop,
      onYouTubePause: noop,
      onYouTubeEnded: noop,
      onYouTubeProgress: noopProgress,
      onYouTubeError: noop,
    }}>
      {children}
    </PlayerContext.Provider>
  );
};
