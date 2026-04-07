import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
  Modal,
  ScrollView,
  TextInput,
  Alert,
  FlatList,
} from 'react-native';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { Song } from '../types';
import { fetchLyrics, LyricLine } from '../lib/lyrics';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

interface FullPlayerProps {
  visible: boolean;
  onClose: () => void;
  navigation?: any;
}

const FullPlayer: React.FC<FullPlayerProps> = ({
  visible,
  onClose,
  navigation,
}) => {
  const {
    playerState,
    togglePlay,
    nextSong,
    previousSong,
    seekTo,
    toggleShuffle,
    toggleRepeat,
    setShowFullPlayer,
    setVolume,
    isDownloaded,
    addToQueue,
    setSleepTimer,
    clearSleepTimer,
    toggleInfiniteRadio,
  } = usePlayer();

  const {
    likedSongs,
    playlists,
    isLiked,
    addToLikedSongs,
    removeFromLikedSongs,
    addToPlaylist,
    createPlaylist,
    downloadSong,
  } = useLibrary();

  const { currentSong, isPlaying, progress, duration, shuffle, repeat, volume, sleepTimerEnd, isInfiniteRadioOn } = playerState;

  const [showMenu, setShowMenu] = useState(false);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
  const [showSleepTimerModal, setShowSleepTimerModal] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);

  const [lyrics, setLyrics] = useState<LyricLine[] | null>(null);
  const [showLyrics, setShowLyrics] = useState(false);
  const [activeLyricIndex, setActiveLyricIndex] = useState(-1);
  const lyricsScrollRef = React.useRef<ScrollView>(null);
  const lyricLayouts = React.useRef<{ [key: number]: { y: number, height: number } }>({});

  // Load Lyrics whenever song changes
  useEffect(() => {
    if (currentSong) {
      setLyrics(null);
      setShowLyrics(false);
      fetchLyrics(currentSong.title, currentSong.artist).then((res) => {
        if (res) setLyrics(res);
      });
    }
  }, [currentSong]);

  // Track active lyric based on sync progress
  useEffect(() => {
    if (lyrics && showLyrics) {
      const index = lyrics.findIndex((l, i) => {
        const nextTime = lyrics[i + 1]?.time || Infinity;
        return progress >= l.time && progress < nextTime;
      });
      if (index !== -1 && index !== activeLyricIndex) {
        setActiveLyricIndex(index);
        // Kinetic auto-scroll into view with EXACT native rendered layout!
        if (lyricsScrollRef.current) {
          const containerHeight = width - 80;
          const layout = lyricLayouts.current[index];
          
          if (layout) {
            const yOffset = Math.max(0, layout.y - containerHeight / 2 + layout.height / 2);
            lyricsScrollRef.current.scrollTo({ y: yOffset, animated: true });
          } else {
            const lineApproxHeight = 50; 
            const yOffset = Math.max(0, index * lineApproxHeight - containerHeight / 2 + lineApproxHeight / 2);
            lyricsScrollRef.current.scrollTo({ y: yOffset, animated: true });
          }
        }
      }
    }
  }, [progress, lyrics, showLyrics, activeLyricIndex]);

  useEffect(() => {
    if (!visible) {
      setShowMenu(false);
      setShowPlaylistModal(false);
      setShowCreatePlaylist(false);
      setShowSleepTimerModal(false);
    }
  }, [visible]);

  if (!currentSong) return null;

  const isCurrentSongLiked = isLiked(currentSong.id);

  const formatTime = (seconds: number): string => {
    if (!seconds || isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progressPercent = duration > 0 ? (progress / duration) * 100 : 0;

  const handleSeek = (x: number) => {
    const newTime = (x / (width - 48)) * duration;
    seekTo(newTime);
  };

  const handleLike = async () => {
    if (isCurrentSongLiked) {
      Alert.alert('Info', 'Song is already liked!');
    } else {
      await addToLikedSongs(currentSong);
      Alert.alert('Success', 'Song added to liked songs!');
    }
  };

  const handleDownload = async () => {
    const offline = await isDownloaded(currentSong.id);
    if (offline) {
      Alert.alert('Info', 'Song is already downloaded!');
      setShowMenu(false);
      return;
    }
    setIsDownloading(true);
    try {
      await downloadSong(currentSong);
      Alert.alert('Success', 'Song downloaded successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to download song');
    } finally {
      setIsDownloading(false);
      setShowMenu(false);
    }
  };

  const handleAddToPlaylist = (playlistId: string) => {
    addToPlaylist(playlistId, currentSong);
    setShowPlaylistModal(false);
    Alert.alert('Success', 'Song added to playlist!');
  };

  const handleCreatePlaylist = async () => {
    if (newPlaylistName.trim()) {
      const playlist = await createPlaylist(newPlaylistName.trim());
      await addToPlaylist(playlist.id, currentSong);
      setShowCreatePlaylist(false);
      setNewPlaylistName('');
      Alert.alert('Success', 'Playlist created and song added!');
    }
  };

  const handleViewArtist = () => {
    setShowMenu(false);
    if (currentSong.artistId && navigation) {
      navigation.navigate('Artist', { id: currentSong.artistId, artistName: currentSong.artist });
    }
  };

  const handleSleepTimerSelect = (minutes: number | null) => {
    if (minutes === null) {
      clearSleepTimer();
      Alert.alert('Sleep Timer', 'Timer turned off.');
    } else {
      setSleepTimer(minutes);
      Alert.alert('Sleep Timer', `Audio will stop in ${minutes} minutes.`);
    }
    setShowSleepTimerModal(false);
  };

  const handleAddToQueue = () => {
    addToQueue(currentSong);
    setShowMenu(false);
    Alert.alert('Success', 'Added to queue!');
  };

  const handleShuffle = () => {
    toggleShuffle();
  };

  const handleRepeat = () => {
    toggleRepeat();
  };

  const handleSeekForward = () => {
    const newTime = Math.min(progress + 15, duration);
    seekTo(newTime);
  };

  const handleSeekBackward = () => {
    const newTime = Math.max(progress - 15, 0);
    seekTo(newTime);
  };

  const handleVolumeToggle = () => {
    if (volume > 0.5) setVolume(0.5);
    else if (volume > 0) setVolume(0);
    else setVolume(1);
  };

  const getVolumeIcon = () => {
    if (volume === 0) return '🔇';
    if (volume <= 0.5) return '🔉';
    return '🔊';
  };

  const getRepeatIcon = () => {
    switch (repeat) {
      case 'one':
        return '🔂';
      case 'all':
        return '🔁';
      default:
        return '➡️';
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <LinearGradient colors={['#434343', '#121212']} style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.headerButton}>
            <Ionicons name="chevron-down" size={32} color="#FFF" />
          </TouchableOpacity>
          <View style={styles.headerTitle}>
            <Text style={styles.headerTitleText}>Now Playing from playlist</Text>
            <Text style={styles.headerSubtitleText}>Liked Songs</Text>
          </View>
          <TouchableOpacity onPress={() => setShowMenu(true)} style={styles.headerButton}>
            <Ionicons name="ellipsis-horizontal" size={24} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Artwork or Lyrics View */}
        {showLyrics && lyrics ? (
          <ScrollView 
            ref={lyricsScrollRef}
            style={styles.lyricsContainer} 
            showsVerticalScrollIndicator={false}
          >
            <View style={{ height: (width - 80) / 2 - 25 }} />
            {lyrics.map((line, index) => (
              <TouchableOpacity 
                key={`lyric-${index}`} 
                onPress={() => seekTo(line.time)}
                onLayout={(e) => {
                  lyricLayouts.current[index] = {
                    y: e.nativeEvent.layout.y,
                    height: e.nativeEvent.layout.height
                  };
                }}
              >
                <Text
                  style={[
                    styles.lyricText,
                    activeLyricIndex === index && styles.activeLyricText,
                  ]}
                >
                  {line.text}
                </Text>
              </TouchableOpacity>
            ))}
            <View style={{ height: 100 }} />
          </ScrollView>
        ) : (
          <View style={styles.artworkContainer}>
            <Image source={{ uri: currentSong.thumbnail }} style={styles.artwork} />
          </View>
        )}

        {/* Info & Like */}
        <View style={styles.infoContainer}>
          <View style={styles.songInfo}>
            <Text style={styles.songTitle} numberOfLines={1}>{currentSong.title}</Text>
            <Text style={styles.songArtist} numberOfLines={1}>{currentSong.artist}</Text>
          </View>
          <TouchableOpacity onPress={handleLike} style={styles.likeButton}>
            <Ionicons name={isCurrentSongLiked ? "heart" : "heart-outline"} size={26} color={isCurrentSongLiked ? "#C8FF00" : "#FFF"} />
          </TouchableOpacity>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <TouchableOpacity
            style={styles.progressTouchArea}
            onPress={(e) => handleSeek(e.nativeEvent.locationX)}
            activeOpacity={1}
          >
            <View style={styles.progressBarBackground}>
              <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
              <View style={[styles.progressThumb, { left: `${progressPercent}%` }]} />
            </View>
          </TouchableOpacity>
          <View style={styles.timeContainer}>
            <Text style={styles.timeText}>{formatTime(progress)}</Text>
            <Text style={styles.timeText}>{formatTime(duration)}</Text>
          </View>
        </View>

        {/* Playback Controls */}
        <View style={styles.controls}>
          <TouchableOpacity onPress={handleShuffle}>
            <Ionicons name="shuffle" size={28} color={shuffle ? '#C8FF00' : '#B3B3B3'} />
          </TouchableOpacity>
          <TouchableOpacity onPress={previousSong}>
            <Ionicons name="play-skip-back" size={40} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={togglePlay}>
            <Ionicons name={isPlaying ? "pause-circle" : "play-circle"} size={76} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={nextSong}>
            <Ionicons name="play-skip-forward" size={40} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleRepeat}>
            <Ionicons name="repeat" size={28} color={repeat !== 'off' ? '#C8FF00' : '#B3B3B3'} />
          </TouchableOpacity>
        </View>

        {/* Bottom Actions */}
        <View style={styles.bottomActions}>
          <TouchableOpacity onPress={() => setShowLyrics(!showLyrics)}>
            <Ionicons name="mic-outline" size={24} color={showLyrics ? '#C8FF00' : '#B3B3B3'} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleVolumeToggle}>
            <Ionicons name={volume === 0 ? "volume-mute-outline" : "volume-high-outline"} size={24} color="#B3B3B3" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowPlaylistModal(true)}>
            <Ionicons name="add-circle-outline" size={24} color="#B3B3B3" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleDownload}>
            <Ionicons name="download-outline" size={24} color={isDownloading ? '#C8FF00' : isDownloaded(currentSong.id) ? '#C8FF00' : '#B3B3B3'} />
          </TouchableOpacity>
        </View>

        {/* Context Menu Modal */}
        <Modal visible={showMenu} transparent animationType="fade">
          <TouchableOpacity
            style={styles.menuOverlay}
            activeOpacity={1}
            onPress={() => setShowMenu(false)}
          >
            <View style={styles.menuContainer}>
              <TouchableOpacity style={styles.menuItem} onPress={handleLike}>
                <Ionicons name={isCurrentSongLiked ? "heart" : "heart-outline"} size={26} color={isCurrentSongLiked ? "#C8FF00" : "#FFF"} style={styles.menuIcon} />
                <Text style={styles.menuText}>
                  {isCurrentSongLiked ? 'Remove from Liked Songs' : 'Like'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.menuItem} onPress={handleDownload}>
                <Ionicons name="download-outline" size={26} color="#FFF" style={styles.menuIcon} />
                <Text style={styles.menuText}>Download</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => {
                  setShowMenu(false);
                  setShowPlaylistModal(true);
                }}
              >
                <Ionicons name="add-circle-outline" size={26} color="#FFF" style={styles.menuIcon} />
                <Text style={styles.menuText}>Add to Playlist</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.menuItem} onPress={handleAddToQueue}>
                <Ionicons name="time-outline" size={26} color="#FFF" style={styles.menuIcon} />
                <Text style={styles.menuText}>Add to Queue</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.menuItem} onPress={handleViewArtist}>
                <Ionicons name="person-outline" size={26} color="#FFF" style={styles.menuIcon} />
                <Text style={styles.menuText}>View Artist</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.menuItem} onPress={() => { setShowMenu(false); setShowSleepTimerModal(true); }}>
                <Ionicons name="moon-outline" size={26} color="#FFF" style={styles.menuIcon} />
                <Text style={styles.menuText}>Sleep Timer {sleepTimerEnd ? '(Active)' : ''}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.menuItem} onPress={() => { toggleInfiniteRadio(); setShowMenu(false); Alert.alert('Infinite Radio', isInfiniteRadioOn ? 'Turned Off' : 'Turned On'); }}>
                <Ionicons name="radio-outline" size={26} color={isInfiniteRadioOn ? "#C8FF00" : "#FFF"} style={styles.menuIcon} />
                <Text style={styles.menuText}>Infinite Radio Mode: {isInfiniteRadioOn ? 'ON' : 'OFF'}</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

        {/* Playlist Modal */}
        <Modal visible={showPlaylistModal} transparent animationType="slide">
          <View style={styles.playlistOverlay}>
            <View style={styles.playlistContainer}>
              <View style={styles.playlistHeader}>
                <Text style={styles.playlistTitle}>Add to Playlist</Text>
                <TouchableOpacity onPress={() => setShowPlaylistModal(false)}>
                  <Ionicons name="close" size={28} color="#8E8E93" />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.newPlaylistButton}
                onPress={() => setShowCreatePlaylist(true)}
              >
                <Ionicons name="add-outline" size={28} color="#C8FF00" style={{ marginRight: 12 }} />
                <Text style={styles.newPlaylistText}>Create New Playlist</Text>
              </TouchableOpacity>

              <ScrollView style={styles.playlistList}>
                {playlists.map((playlist) => (
                  <TouchableOpacity
                    key={playlist.id}
                    style={styles.playlistItem}
                    onPress={() => handleAddToPlaylist(playlist.id)}
                  >
                    <Image
                      source={{ uri: playlist.imageUrl || 'https://via.placeholder.com/50' }}
                      style={styles.playlistImage}
                    />
                    <View style={styles.playlistInfo}>
                      <Text style={styles.playlistName}>{playlist.name}</Text>
                      <Text style={styles.playlistCount}>
                        {playlist.songs.length} songs
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
                {playlists.length === 0 && (
                  <Text style={styles.noPlaylists}>No playlists yet</Text>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Create Playlist Modal */}
        <Modal visible={showCreatePlaylist} transparent animationType="fade">
          <View style={styles.createPlaylistOverlay}>
            <View style={styles.createPlaylistContainer}>
              <Text style={styles.createPlaylistTitle}>New Playlist</Text>
              <TextInput
                style={styles.playlistInput}
                placeholder="Playlist name"
                placeholderTextColor="#8E8E93"
                value={newPlaylistName}
                onChangeText={setNewPlaylistName}
              />
              <View style={styles.createPlaylistActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => {
                    setShowCreatePlaylist(false);
                    setNewPlaylistName('');
                  }}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.createButton}
                  onPress={handleCreatePlaylist}
                >
                  <Text style={styles.createButtonText}>Create</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Sleep Timer Modal */}
        <Modal visible={showSleepTimerModal} transparent animationType="slide">
          <View style={styles.playlistOverlay}>
            <View style={styles.playlistContainer}>
              <View style={styles.playlistHeader}>
                <Text style={styles.playlistTitle}>Sleep Timer</Text>
                <TouchableOpacity onPress={() => setShowSleepTimerModal(false)}>
                  <Ionicons name="close" size={28} color="#8E8E93" />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.playlistList}>
                {[15, 30, 45, 60].map((minutes) => (
                  <TouchableOpacity
                    key={minutes}
                    style={styles.playlistItem}
                    onPress={() => handleSleepTimerSelect(minutes)}
                  >
                    <Text style={[styles.playlistName, { marginLeft: 12 }]}>{minutes} Minutes</Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity
                  style={styles.playlistItem}
                  onPress={() => handleSleepTimerSelect(null)}
                >
                  <Text style={[styles.playlistName, { marginLeft: 12, color: '#FF453A' }]}>Turn Off Timer</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </Modal>
      </LinearGradient>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0D',
    paddingTop: 50,
  },
  bottomActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 28,
    marginTop: 25,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  headerButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerIcon: {
    color: '#FFF',
    fontSize: 24,
  },
  headerTitle: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitleText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  headerSubtitleText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: 'bold',
    marginTop: 2,
  },
  artworkContainer: {
    alignItems: 'center',
    paddingHorizontal: 40,
    marginTop: 20,
  },
  artwork: {
    width: width - 80,
    height: width - 80,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  lyricsContainer: {
    width: width - 80,
    height: width - 80,
    marginTop: 20,
    alignSelf: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 12,
    padding: 20,
  },
  lyricText: {
    color: '#8E8E93',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'left',
  },
  activeLyricText: {
    color: '#C8FF00',
    fontSize: 28,
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginTop: 30,
  },
  songInfo: {
    flex: 1,
  },
  songTitle: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: 'bold',
  },
  songArtist: {
    color: '#B3B3B3',
    fontSize: 17,
    marginTop: 2,
  },
  lyricsButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  lyricsIcon: {
    fontSize: 24,
    color: '#8E8E93',
  },
  activeLyricsIcon: {
    color: '#C8FF00',
  },
  likeButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  likeIcon: {
    fontSize: 28,
  },
  progressContainer: {
    paddingHorizontal: 24,
    marginTop: 35,
  },
  progressTouchArea: {
    height: 24,
    justifyContent: 'center',
    width: '100%',
  },
  progressBarBackground: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 2,
    width: '100%',
    position: 'relative',
  },
  progressFill: {
    height: 4,
    backgroundColor: '#C8FF00',
    borderRadius: 2,
    position: 'absolute',
    left: 0,
    top: 0,
  },
  progressThumb: {
    width: 12,
    height: 12,
    backgroundColor: '#C8FF00',
    borderRadius: 6,
    position: 'absolute',
    top: -4, 
    marginLeft: -6,
  },
  timeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  timeText: {
    color: '#B3B3B3',
    fontSize: 12,
    fontWeight: '500',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 28,
    marginTop: 15,
  },

  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContainer: {
    backgroundColor: '#1E1E22',
    borderRadius: 16,
    padding: 16,
    width: width - 48,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  menuIcon: { marginRight: 16 },
  menuText: {
    color: '#FFF',
    fontSize: 16,
  },
  playlistOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  playlistContainer: {
    backgroundColor: '#1E1E22',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: height * 0.7,
  },
  playlistHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  playlistTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  closeButton: {
    color: '#8E8E93',
    fontSize: 20,
  },
  newPlaylistButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  newPlaylistIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  newPlaylistText: {
    color: '#C8FF00',
    fontSize: 16,
  },
  playlistList: {
    padding: 16,
  },
  playlistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  playlistImage: {
    width: 50,
    height: 50,
    borderRadius: 4,
  },
  playlistInfo: {
    marginLeft: 12,
  },
  playlistName: {
    color: '#FFF',
    fontSize: 16,
  },
  playlistCount: {
    color: '#8E8E93',
    fontSize: 12,
  },
  noPlaylists: {
    color: '#8E8E93',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 20,
  },
  createPlaylistOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  createPlaylistContainer: {
    backgroundColor: '#1E1E22',
    borderRadius: 16,
    padding: 24,
    width: width - 48,
  },
  createPlaylistTitle: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  playlistInput: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 8,
    padding: 16,
    color: '#FFF',
    fontSize: 16,
    marginBottom: 20,
  },
  createPlaylistActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 16,
  },
  cancelButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  cancelButtonText: {
    color: '#8E8E93',
    fontSize: 16,
  },
  createButton: {
    backgroundColor: '#C8FF00',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 24,
  },
  createButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default FullPlayer;
