import React, { useRef, useEffect, useCallback, forwardRef, useImperativeHandle } from 'react';
import { View, StyleSheet } from 'react-native';
import { Audio } from 'expo-av';
import { Song } from '../types';

export interface AudioPlayerRef {
  play: () => Promise<void>;
  pause: () => Promise<void>;
  seekTo: (seconds: number) => Promise<void>;
  loadVideo: (videoId: string) => Promise<void>;
  getCurrentTime: () => number;
  stop: () => Promise<void>;
}

interface AudioPlayerProps {
  videoId?: string;
  autoplay?: boolean;
  onReady?: (duration: number) => void;
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
  onProgress?: (currentTime: number, duration: number) => void;
  onError?: (error: any) => void;
  style?: any;
}

export const AudioPlayer = forwardRef<AudioPlayerRef, AudioPlayerProps>(({
  videoId,
  autoplay = true,
  onReady,
  onPlay,
  onPause,
  onEnded,
  onProgress,
  onError,
  style,
}, ref) => {
  const soundRef = useRef<Audio.Sound | null>(null);
  const currentVideoIdRef = useRef<string>(videoId || '');
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isPlayingRef = useRef(false);
  const currentTimeRef = useRef(0);

  // Initialize Audio
  useEffect(() => {
    const initAudio = async () => {
      try {
        // Set up audio session for background playback
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          staysActiveInBackground: true,
          playsInSilentModeIOS: true,
          shouldDuckAndroid: true,
          playThroughEarpieceAndroid: false,
        });
      } catch (error) {
        console.error('Error setting audio mode:', error);
      }
    };
    
    initAudio();

    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, []);

  // Start progress tracking
  const startProgressTracking = useCallback(() => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }

    progressIntervalRef.current = setInterval(async () => {
      if (soundRef.current && isPlayingRef.current) {
        try {
          const status = await soundRef.current.getStatusAsync();
          if (status.isLoaded) {
            currentTimeRef.current = status.positionMillis / 1000;
            onProgress?.(currentTimeRef.current, status.durationMillis ? status.durationMillis / 1000 : 0);
          }
        } catch (error) {
          // Silent fail for progress updates
        }
      }
    }, 500);
  }, [onProgress]);

  // Load and play audio
  const loadAndPlayAudio = useCallback(async (newVideoId: string) => {
    try {
      // YouTube videos are handled by YouTubeAudioPlayer (WebView with IFrame API)
      // AudioPlayer only handles direct audio URLs (http/https links)
      // Skip if this is a YouTube video ID (YouTube IDs are 11 characters)
      if (newVideoId && newVideoId.length < 20 && !newVideoId.startsWith('http')) {
        console.log('Skipping AudioPlayer for YouTube ID:', newVideoId, '(handled by YouTubeAudioPlayer)');
        return;
      }

      // Clean up existing sound
      if (soundRef.current) {
        try {
          await soundRef.current.unloadAsync();
        } catch (e) {
          // Ignore unload errors
        }
        soundRef.current = null;
      }

      currentVideoIdRef.current = newVideoId;
      
      console.log('Loading direct audio URL:', newVideoId);

      // Create sound with direct audio URL
      const { sound } = await Audio.Sound.createAsync(
        { uri: newVideoId },
        { 
          shouldPlay: autoplay,
          progressUpdateIntervalMillis: 500,
        }
      );

      soundRef.current = sound;
      if (autoplay) {
        isPlayingRef.current = true;
      }

      // Set up status update callback
      soundRef.current.setOnPlaybackStatusUpdate((status: any) => {
        if (status.isLoaded) {
          currentTimeRef.current = status.positionMillis / 1000;

          // Handle duration
          if (status.durationMillis && onReady) {
            onReady(status.durationMillis / 1000);
          }

          // Handle state changes
          if (status.isPlaying) {
            isPlayingRef.current = true;
            onPlay?.();
          } else if (!status.isPlaying && status.positionMillis > 0 && !status.didJustFinish) {
            isPlayingRef.current = false;
            onPause?.();
          }

          // Handle ended
          if (status.didJustFinish) {
            isPlayingRef.current = false;
            onEnded?.();
          }

          // Send progress updates
          if (status.durationMillis) {
            onProgress?.(currentTimeRef.current, status.durationMillis / 1000);
          }
        } else if (status.error) {
          console.error('Playback error:', status.error);
          onError?.(status.error);
          isPlayingRef.current = false;
        }
      });

      const status = await soundRef.current.getStatusAsync();
      if (status.isLoaded && status.durationMillis) {
        onReady?.(status.durationMillis / 1000);
      }

      startProgressTracking();
    } catch (error) {
      console.error('Error loading audio:', error);
      onError?.(error);
      isPlayingRef.current = false;
    }
  }, [autoplay, onReady, onPlay, onPause, onEnded, onProgress, onError, startProgressTracking]);

  // Expose interface methods
  useImperativeHandle(ref, () => ({
    play: async () => {
      try {
        if (soundRef.current) {
          await soundRef.current.playAsync();
          isPlayingRef.current = true;
        }
      } catch (error) {
        console.error('Play error:', error);
      }
    },
    pause: async () => {
      try {
        if (soundRef.current) {
          await soundRef.current.pauseAsync();
          isPlayingRef.current = false;
        }
      } catch (error) {
        console.error('Pause error:', error);
      }
    },
    seekTo: async (seconds: number) => {
      try {
        if (soundRef.current) {
          await soundRef.current.setPositionAsync(seconds * 1000);
          currentTimeRef.current = seconds;
        }
      } catch (error) {
        console.error('Seek error:', error);
      }
    },
    loadVideo: async (newVideoId: string) => {
      await loadAndPlayAudio(newVideoId);
    },
    getCurrentTime: () => {
      return currentTimeRef.current;
    },
    stop: async () => {
      try {
        if (soundRef.current) {
          await soundRef.current.stopAsync();
          isPlayingRef.current = false;
        }
      } catch (error) {
        console.error('Stop error:', error);
      }
    },
  }));

  // Load initial video
  useEffect(() => {
    if (videoId && videoId !== currentVideoIdRef.current) {
      loadAndPlayAudio(videoId);
    }
  }, [videoId, loadAndPlayAudio]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
      }
    };
  }, []);

  return <View style={[styles.container, style]} />;
});

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    width: 0,
    height: 0,
    opacity: 0,
  },
});

export default AudioPlayer;
