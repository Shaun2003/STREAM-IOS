import React, { useRef, useEffect, useCallback, forwardRef, useImperativeHandle } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { WebView } from 'react-native-webview';
import { Song } from '../types';

const { width, height } = Dimensions.get('window');

// Simple audio player using HTML5 with URL-based loading
const createAudioPlayerHTML = (audioUrl: string, autoplay: boolean = true) => `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: #000; }
    audio { display: none; }
  </style>
</head>
<body>
  <audio id="audioPlayer" crossorigin="anonymous"></audio>
  <script>
    var audioPlayer = document.getElementById('audioPlayer');
    var isReady = false;
    var isPlaying = false;
    var currentTime = 0;
    var duration = 0;

    // Set audio source
    audioPlayer.src = '${audioUrl}';
    audioPlayer.crossOrigin = 'anonymous';

    // Ready state
    audioPlayer.addEventListener('canplay', function() {
      if (!isReady) {
        isReady = true;
        duration = audioPlayer.duration || 0;
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'ready',
          duration: duration,
          videoId: 'audio'
        }));
      }
    });

    audioPlayer.addEventListener('canplaythrough', function() {
      if (!isReady) {
        isReady = true;
        duration = audioPlayer.duration || 0;
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'ready',
          duration: duration,
          videoId: 'audio'
        }));
      }
    });

    // Play state
    audioPlayer.addEventListener('play', function() {
      isPlaying = true;
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'stateChange',
        state: 1
      }));
    });

    // Pause state
    audioPlayer.addEventListener('pause', function() {
      isPlaying = false;
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'stateChange',
        state: 2
      }));
    });

    // Ended state
    audioPlayer.addEventListener('ended', function() {
      isPlaying = false;
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'stateChange',
        state: 0
      }));
    });

    // Progress updates
    audioPlayer.addEventListener('timeupdate', function() {
      currentTime = audioPlayer.currentTime;
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'progress',
        currentTime: currentTime,
        duration: audioPlayer.duration || duration
      }));
    });

    // Duration change
    audioPlayer.addEventListener('durationchange', function() {
      if (audioPlayer.duration > 0) {
        duration = audioPlayer.duration;
      }
    });

    // Error handling
    audioPlayer.addEventListener('error', function() {
      var errorMsg = 'Unknown error';
      if (audioPlayer.error) {
        switch(audioPlayer.error.code) {
          case 1: errorMsg = 'Audio loading aborted'; break;
          case 2: errorMsg = 'Network error'; break;
          case 3: errorMsg = 'Audio loading canceled'; break;
          case 4: errorMsg = 'Unsupported audio format'; break;
        }
      }
      console.error('Audio error:', errorMsg);
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'error',
        code: audioPlayer.error ? audioPlayer.error.code : 999,
        message: errorMsg
      }));
    });

    // Metadata loaded
    audioPlayer.addEventListener('loadedmetadata', function() {
      duration = audioPlayer.duration;
    });

    // Control functions
    function playAudio() {
      if (audioPlayer) {
        audioPlayer.play().catch(function(error) {
          console.log('Play error:', error);
        });
      }
    }

    function pauseAudio() {
      if (audioPlayer) {
        audioPlayer.pause();
      }
    }

    function seekTo(seconds) {
      if (audioPlayer && isReady) {
        audioPlayer.currentTime = seconds;
      }
    }

    function loadAudio(url) {
      audioPlayer.src = url;
      audioPlayer.load();
    }

    function getCurrentTime() {
      return audioPlayer ? audioPlayer.currentTime : 0;
    }

    // Auto-play if requested
    ${autoplay ? 'setTimeout(playAudio, 500);' : ''}
  </script>
</body>
</html>
`;

export interface YouTubePlayerRef {
  play: () => void;
  pause: () => void;
  seekTo: (seconds: number) => void;
  loadVideo: (videoId: string) => void;
  getCurrentTime: () => number;
}

interface YouTubePlayerProps {
  videoId?: string;
  audioUrl?: string;
  autoplay?: boolean;
  onReady?: (duration: number) => void;
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
  onProgress?: (currentTime: number, duration: number) => void;
  onError?: (error: any) => void;
  style?: any;
}

export const YouTubePlayer = forwardRef<YouTubePlayerRef, YouTubePlayerProps>(({
  videoId,
  audioUrl,
  autoplay = true,
  onReady,
  onPlay,
  onPause,
  onEnded,
  onProgress,
  onError,
  style,
}, ref) => {
  const webViewRef = useRef<WebView>(null);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const currentVideoIdRef = useRef<string>(videoId || '');
  const currentAudioUrlRef = useRef<string>(audioUrl || '');
  const isReadyRef = useRef(false);

  useImperativeHandle(ref, () => ({
    play: () => {
      if (webViewRef.current) {
        webViewRef.current.injectJavaScript('playAudio();');
      }
    },
    pause: () => {
      if (webViewRef.current) {
        webViewRef.current.injectJavaScript('pauseAudio();');
      }
    },
    seekTo: (seconds: number) => {
      if (webViewRef.current) {
        webViewRef.current.injectJavaScript(`seekTo(${seconds});`);
      }
    },
    loadVideo: (newVideoId: string) => {
      currentVideoIdRef.current = newVideoId;
      if (webViewRef.current) {
        // Inject loadAudio function which will load audio from URL
        webViewRef.current.injectJavaScript(`
          var audioUrl = 'https://www.youtube.com/watch?v=${newVideoId}';
          loadAudio(audioUrl);
        `);
      }
    },
    getCurrentTime: () => {
      if (webViewRef.current) {
        let time = 0;
        webViewRef.current.injectJavaScript(`
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'getTime',
            time: getCurrentTime()
          }));
        `);
      }
      return 0;
    },
  }));

  const handleMessage = useCallback((event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);

      switch (data.type) {
        case 'ready':
          isReadyRef.current = true;
          if (onReady && data.duration) {
            onReady(data.duration);
          }
          // Start progress tracking
          if (progressIntervalRef.current) {
            clearInterval(progressIntervalRef.current);
          }
          progressIntervalRef.current = setInterval(() => {
            if (webViewRef.current && isReadyRef.current) {
              webViewRef.current.injectJavaScript(`
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'progress',
                  currentTime: getCurrentTime(),
                  duration: player ? player.getDuration() : 0
                }));
              `);
            }
          }, 1000);
          break;

        case 'stateChange':
          if (data.state === 1) { // Playing
            onPlay?.();
          } else if (data.state === 2) { // Paused
            onPause?.();
          } else if (data.state === 0) { // Ended
            onEnded?.();
          }
          if (data.currentTime !== undefined && data.duration !== undefined) {
            onProgress?.(data.currentTime, data.duration);
          }
          break;

        case 'progress':
          if (data.currentTime !== undefined && data.duration !== undefined) {
            onProgress?.(data.currentTime, data.duration);
          }
          break;

        case 'error':
          onError?.(data.code);
          break;
      }
    } catch (error) {
      console.error('Error parsing YouTube player message:', error);
    }
  }, [onReady, onPlay, onPause, onEnded, onProgress, onError]);

  useEffect(() => {
    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, []);

  if (!videoId && !audioUrl) {
    return null;
  }

  // Use audioUrl if provided, otherwise use videoId to construct YouTube URL
  const urlToUse = audioUrl || `https://www.youtube.com/watch?v=${videoId}`;
  const html = createAudioPlayerHTML(urlToUse, autoplay);

  return (
    <View style={[styles.container, style]}>
      <WebView
        ref={webViewRef}
        source={{ html }}
        style={styles.webview}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        onMessage={handleMessage}
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        scalesPageToFit={false}
        allowsFullscreenVideo={true}
        mixedContentMode="always"
        startInLoadingState={true}
        onError={(error) => {
          console.log('WebView error:', error.nativeEvent);
        }}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  webview: {
    width: 1,
    height: 1,
  },
});

export default YouTubePlayer;
