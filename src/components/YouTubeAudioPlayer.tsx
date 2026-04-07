import React, { useRef, useImperativeHandle, forwardRef, useCallback, useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

// Build the YouTube IFrame HTML.
// Key fix: include `origin: 'https://www.youtube.com'` in playerVars so YouTube
// accepts the embed request coming from the React Native WebView (which otherwise
// has a null / file:// origin and gets rejected with error 153).
const createYouTubeAudioHTML = (videoId: string, autoplay: boolean = true): string => {
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: #000; }
    #player { position: absolute; top: -9999px; left: -9999px; width: 1px; height: 1px; }
  </style>
</head>
<body>
  <div id="player"></div>
  <script>
    var tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    var firstScriptTag = document.getElementsByTagName('script')[0];
    firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

    var player;
    var isReady = false;

    window.onYouTubeIframeAPIReady = function() {
      player = new YT.Player('player', {
        videoId: '${videoId}',
        playerVars: {
          autoplay: ${autoplay ? 1 : 0},
          controls: 1,
          modestbranding: 1,
          rel: 0,
          showinfo: 0,
          fs: 0,
          playsinline: 1,
          loop: 0,
          mute: 0,
          iv_load_policy: 3,
          origin: 'https://www.youtube.com'
        },
        events: {
          'onReady': onPlayerReady,
          'onStateChange': onPlayerStateChange,
          'onError': onPlayerError
        }
      });
    };

    function onPlayerReady(event) {
      isReady = true;
      player.setVolume(100);
      // getDuration() returns 0 here — metadata hasn't loaded yet.
      // Real duration is sent from onPlayerStateChange once video starts playing.
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'ready',
        duration: 0,
        videoId: player.getVideoData().video_id
      }));
    }

    function onPlayerStateChange(event) {
      var state = -1;
      if (event.data === YT.PlayerState.UNSTARTED) state = -1;
      if (event.data === YT.PlayerState.ENDED) state = 0;
      if (event.data === YT.PlayerState.PLAYING) state = 1;
      if (event.data === YT.PlayerState.PAUSED) state = 2;
      if (event.data === YT.PlayerState.BUFFERING) state = 3;
      if (event.data === YT.PlayerState.CUED) state = 5;

      var dur = 0;
      try { dur = player.getDuration ? player.getDuration() : 0; } catch(e) {}
      var cur = 0;
      try { cur = player.getCurrentTime ? player.getCurrentTime() : 0; } catch(e) {}

      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'stateChange',
        state: state,
        currentTime: cur,
        duration: dur
      }));
    }

    function onPlayerError(event) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'error',
        code: event.data
      }));
    }

    function seekTo(seconds) {
      if (player && isReady) { player.seekTo(seconds, true); }
    }

    function playVideo() {
      if (player && isReady) { player.playVideo(); }
    }

    function pauseVideo() {
      if (player && isReady) { player.pauseVideo(); }
    }

    function loadVideo(newVideoId) {
      if (player && isReady) { player.loadVideoById(newVideoId, 0, 'large'); }
    }

    function setVolume(vol) {
      if (player && isReady) { player.setVolume(vol); }
    }

    function getCurrentTime() {
      try { return (player && isReady && player.getCurrentTime) ? player.getCurrentTime() : 0; } catch(e) { return 0; }
    }

    function getDuration() {
      try { return (player && isReady && player.getDuration) ? player.getDuration() : 0; } catch(e) { return 0; }
    }
  </script>
</body>
</html>`;
};

export interface YouTubePlayerRef {
  play: () => void;
  pause: () => void;
  seekTo: (seconds: number) => void;
  loadVideo: (videoId: string) => void;
  setVolume: (volume: number) => void;
}

interface YouTubePlayerProps {
  videoId?: string;
  autoplay?: boolean;
  onReady?: (duration: number) => void;
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
  onProgress?: (currentTime: number, duration: number) => void;
  onError?: (error: any) => void;
}

export const YouTubePlayer = forwardRef<YouTubePlayerRef, YouTubePlayerProps>((
  {
    videoId,
    autoplay = true,
    onReady,
    onPlay,
    onPause,
    onEnded,
    onProgress,
    onError,
  },
  ref
) => {
  const webViewRef = useRef<WebView>(null);
  const [html, setHtml] = useState<string>('');
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const currentVideoIdRef = useRef<string>(videoId || '');
  const readyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isReadyRef = useRef(false);

  // Regenerate HTML when videoId changes
  useEffect(() => {
    isReadyRef.current = false;

    if (videoId) {
      currentVideoIdRef.current = videoId;
      setHtml(createYouTubeAudioHTML(videoId, autoplay));

      // 10-second fallback: if the player never fires onReady the video may be blocked
      if (readyTimeoutRef.current) clearTimeout(readyTimeoutRef.current);
      readyTimeoutRef.current = setTimeout(() => {
        if (!isReadyRef.current) {
          console.log('YouTube player timeout after 10s — video may be unavailable');
          onError?.({ code: 153, message: 'Video not embeddable or unavailable' });
        }
      }, 10000);
    }

    return () => {
      if (readyTimeoutRef.current) clearTimeout(readyTimeoutRef.current);
    };
  }, [videoId, autoplay]);

  useImperativeHandle(ref, () => ({
    play: () => {
      webViewRef.current?.injectJavaScript('playVideo(); true;');
    },
    pause: () => {
      webViewRef.current?.injectJavaScript('pauseVideo(); true;');
    },
    seekTo: (seconds: number) => {
      webViewRef.current?.injectJavaScript(`seekTo(${seconds}); true;`);
    },
    loadVideo: (newVideoId: string) => {
      currentVideoIdRef.current = newVideoId;
      webViewRef.current?.injectJavaScript(`loadVideo('${newVideoId}'); true;`);
    },
    setVolume: (volume: number) => {
      webViewRef.current?.injectJavaScript(`setVolume(${volume}); true;`);
    },
  }));

  const handleMessage = useCallback((event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);

      switch (data.type) {
        case 'ready':
          console.log('YouTube player ready');
          isReadyRef.current = true;
          if (readyTimeoutRef.current) clearTimeout(readyTimeoutRef.current);
          onReady?.(data.duration ?? 0);

          // Start polling for progress every second
          if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
          progressIntervalRef.current = setInterval(() => {
            webViewRef.current?.injectJavaScript(`
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'progress',
                currentTime: getCurrentTime(),
                duration: getDuration()
              })); true;
            `);
          }, 1000);
          break;

        case 'stateChange':
          console.log('YouTube state change:', data.state, 'duration:', data.duration);
          // Pass the real duration along with state changes
          if (data.state === 1) {
            // PLAYING — also update duration now that metadata is loaded
            if (data.duration > 0) onReady?.(data.duration);
            onPlay?.();
          } else if (data.state === 2) {
            onPause?.();
          } else if (data.state === 0) {
            onEnded?.();
          }
          break;

        case 'progress':
          onProgress?.(data.currentTime, data.duration);
          break;

        case 'error':
          console.error('YouTube error:', data.code);
          if (readyTimeoutRef.current) clearTimeout(readyTimeoutRef.current);
          if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
          onError?.(data.code);
          break;
      }
    } catch (error) {
      console.error('Error parsing YouTube message:', error);
    }
  }, [onReady, onPlay, onPause, onEnded, onProgress, onError]);

  // Cleanup intervals on unmount
  useEffect(() => {
    return () => {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
      if (readyTimeoutRef.current) clearTimeout(readyTimeoutRef.current);
    };
  }, []);

  if (!html) return null;

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        // Use baseUrl so YouTube sees a valid embedding origin (fixes error 153)
        source={{ html, baseUrl: 'https://www.youtube.com' }}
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
        allowsFullscreenVideo={false}
        hideKeyboardAccessoryView={true}
        startInLoadingState={false}
        bounces={false}
        geolocationEnabled={false}
        originWhitelist={['*']}
        mixedContentMode="always"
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
