import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';

const { width } = Dimensions.get('window');

const ACCENT = '#C8FF00';
const SURFACE = 'rgba(255,255,255,0.06)';

const PlayerBar: React.FC<{ onPress?: () => void }> = ({ onPress }) => {
  const { playerState, togglePlay, setShowFullPlayer } = usePlayer();
  const { isLiked, addToLikedSongs, removeFromLikedSongs } = useLibrary();
  const { currentSong, isPlaying, progress, duration } = playerState;

  if (!currentSong) return null;

  const progressPercent = duration > 0 ? (progress / duration) * 100 : 0;
  const liked = isLiked(currentSong.id);

  const handlePress = () => {
    if (onPress) onPress();
    else setShowFullPlayer(true);
  };

  const handleLike = () => {
    if (liked) removeFromLikedSongs(currentSong.id);
    else addToLikedSongs(currentSong);
  };

  return (
    <TouchableOpacity style={styles.container} onPress={handlePress} activeOpacity={0.95}>
      <View style={styles.content}>
        {/* Thumbnail */}
        <Image source={{ uri: currentSong.thumbnail }} style={styles.thumbnail} />

        {/* Song Info */}
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>{currentSong.title}</Text>
          <Text style={styles.artist} numberOfLines={1}>{currentSong.artist}</Text>
        </View>

        {/* Controls */}
        <View style={styles.controls}>
          <TouchableOpacity onPress={handleLike} style={styles.iconButton}>
            <Ionicons
              name={liked ? "heart" : "heart-outline"}
              size={24}
              color={liked ? ACCENT : '#B3B3B3'}
            />
          </TouchableOpacity>
          <TouchableOpacity onPress={togglePlay} style={styles.playButton}>
            <Ionicons name={isPlaying ? "pause" : "play"} size={24} color="#FFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressBarBackground}>
        <View style={[styles.progressLine, { width: `${progressPercent}%` }]} />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 85,
    alignSelf: 'center',
    width: '96%',
    backgroundColor: 'rgba(20,20,25,0.85)',
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 6,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    paddingRight: 14,
  },
  thumbnail: {
    width: 44,
    height: 44,
    borderRadius: 6,
    backgroundColor: SURFACE,
  },
  info: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  title: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
  artist: {
    color: '#B3B3B3',
    fontSize: 12,
    marginTop: 2,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconButton: {
    padding: 6,
  },
  playButton: {
    padding: 6,
    backgroundColor: ACCENT,
    borderRadius: 24,
  },
  progressBarBackground: {
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.12)',
    width: '100%',
    position: 'absolute',
    bottom: 0,
  },
  progressLine: {
    height: '100%',
    backgroundColor: ACCENT,
  },
});

export default PlayerBar;