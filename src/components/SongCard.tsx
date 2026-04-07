import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Modal,
  Alert,
} from 'react-native';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { Song } from '../types';
import { Ionicons } from '@expo/vector-icons';

interface SongCardProps {
  song: Song;
  onPress?: (song: Song) => void;
  showArtist?: boolean;
  navigation?: any;
}

const SongCard: React.FC<SongCardProps> = ({ song, onPress, showArtist = true, navigation }) => {
  const { playerState, playSong, addToQueue, downloadSong } = usePlayer();
  const {
    isLiked,
    addToLikedSongs,
    removeFromLikedSongs,
    playlists,
    addToPlaylist,
    createPlaylist,
  } = useLibrary();

  const [showMenu, setShowMenu] = useState(false);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);

  const isSongLiked = isLiked(song.id);

  const handlePlay = () => {
    if (onPress) {
      onPress(song);
    } else {
      playSong(song);
    }
  };

  const handleLike = async () => {
    if (isSongLiked) {
      await removeFromLikedSongs(song.id);
    } else {
      await addToLikedSongs(song);
    }
    setShowMenu(false);
  };

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      await downloadSong(song);
      Alert.alert('Success', 'Song downloaded successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to download song');
    } finally {
      setIsDownloading(false);
      setShowMenu(false);
    }
  };

  const handleAddToQueue = () => {
    addToQueue(song);
    setShowMenu(false);
    Alert.alert('Added to Queue', `"${song.title}" has been added to queue`);
  };

  const handleAddToPlaylist = (playlistId: string) => {
    addToPlaylist(playlistId, song);
    setShowPlaylistModal(false);
    Alert.alert('Success', 'Song added to playlist!');
  };

  const handleCreatePlaylist = async () => {
    if (newPlaylistName.trim()) {
      const playlist = await createPlaylist(newPlaylistName.trim());
      await addToPlaylist(playlist.id, song);
      setShowCreatePlaylist(false);
      setNewPlaylistName('');
      Alert.alert('Success', 'Playlist created and song added!');
    }
  };

  const handleViewArtist = () => {
    setShowMenu(false);
    if (song.artistId && navigation) {
      navigation.navigate('Artist', { artistId: song.artistId, artistName: song.artist });
    }
  };

  const formatDuration = (seconds: number): string => {
    if (!seconds) return '--:--';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.songContainer} onPress={handlePlay}>
        <View style={styles.thumbnailContainer}>
          <Image source={{ uri: song.thumbnail }} style={styles.thumbnail} />
          {playerState.currentSong?.id === song.id && (
            <View style={styles.playingOverlay}>
              <Ionicons
                name={playerState.isPlaying ? 'stats-chart' : 'pause'}
                size={22}
                color="#C8FF00"
              />
            </View>
          )}
        </View>
        <View style={styles.songInfo}>
          <Text style={styles.songTitle} numberOfLines={1}>{song.title}</Text>
          {showArtist && (
            <Text style={styles.songArtist} numberOfLines={1}>{song.artist}</Text>
          )}
        </View>
        {song.duration > 0 && (
          <Text style={styles.duration}>{formatDuration(song.duration)}</Text>
        )}
        <TouchableOpacity
          style={styles.moreButton}
          onPress={() => setShowMenu(true)}
        >
          <Ionicons name="ellipsis-vertical" size={20} color="#B3B3B3" />
        </TouchableOpacity>
      </TouchableOpacity>

      {/* Context Menu Modal */}
      <Modal visible={showMenu} transparent animationType="fade">
        <TouchableOpacity
          style={styles.menuOverlay}
          activeOpacity={1}
          onPress={() => setShowMenu(false)}
        >
          <View style={styles.menuContainer}>
            <View style={styles.menuHeader}>
              <Image source={{ uri: song.thumbnail }} style={styles.menuThumbnail} />
              <View style={styles.menuHeaderInfo}>
                <Text style={styles.menuTitle} numberOfLines={1}>{song.title}</Text>
                <Text style={styles.menuArtist} numberOfLines={1}>{song.artist}</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.menuItem} onPress={handleLike}>
              <Ionicons name={isSongLiked ? 'heart' : 'heart-outline'} size={24} color={isSongLiked ? '#1ED760' : '#FFF'} style={styles.menuIcon} />
              <Text style={styles.menuText}>
                {isSongLiked ? 'Remove from Liked Songs' : 'Like'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={handleAddToQueue}>
              <Ionicons name="list" size={24} color="#FFF" style={styles.menuIcon} />
              <Text style={styles.menuText}>Add to Queue</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={handleDownload}>
              <Ionicons name={isDownloading ? 'hourglass-outline' : 'download-outline'} size={24} color="#FFF" style={styles.menuIcon} />
              <Text style={styles.menuText}>Download</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => {
                setShowMenu(false);
                setShowPlaylistModal(true);
              }}
            >
              <Ionicons name="add-circle-outline" size={24} color="#FFF" style={styles.menuIcon} />
              <Text style={styles.menuText}>Add to Playlist</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={handleViewArtist}>
              <Ionicons name="person-outline" size={24} color="#FFF" style={styles.menuIcon} />
              <Text style={styles.menuText}>View Artist</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Playlist Modal */}
      <Modal visible={showPlaylistModal} transparent animationType="slide">
        <TouchableOpacity
          style={styles.playlistOverlay}
          activeOpacity={1}
          onPress={() => setShowPlaylistModal(false)}
        >
          <View style={styles.playlistContainer}>
            <View style={styles.playlistHeader}>
              <Text style={styles.playlistTitle}>Add to Playlist</Text>
              <TouchableOpacity onPress={() => setShowPlaylistModal(false)}>
                <Ionicons name="close" size={28} color="#B3B3B3" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.newPlaylistButton}
              onPress={() => setShowCreatePlaylist(true)}
            >
              <Ionicons name="add" size={32} color="#1ED760" style={{ marginRight: 12 }} />
              <Text style={styles.newPlaylistText}>Create New Playlist</Text>
            </TouchableOpacity>

            <View style={styles.playlistList}>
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
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Create Playlist Modal */}
      <Modal visible={showCreatePlaylist} transparent animationType="fade">
        <TouchableOpacity
          style={styles.createOverlay}
          activeOpacity={1}
          onPress={() => setShowCreatePlaylist(false)}
        >
          <View style={styles.createContainer} onStartShouldSetResponder={() => true}>
            <Text style={styles.createTitle}>New Playlist</Text>
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Playlist name</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.inputText}
                  value={newPlaylistName}
                  onChangeText={setNewPlaylistName}
                  placeholder="Enter playlist name"
                  placeholderTextColor="#8E8E93"
                />
              </View>
            </View>
            <View style={styles.createActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => {
                  setShowCreatePlaylist(false);
                  setNewPlaylistName('');
                }}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.createBtn}
                onPress={handleCreatePlaylist}
              >
                <Text style={styles.createBtnText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 8,
  },
  songContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.03)',
  },
  thumbnailContainer: {
    width: 50,
    height: 50,
    position: 'relative',
  },
  thumbnail: {
    width: 50,
    height: 50,
    borderRadius: 4,
    backgroundColor: '#1E1E22',
  },
  playingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  songInfo: {
    flex: 1,
    marginLeft: 12,
  },
  songTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '500',
  },
  songArtist: {
    color: '#8E8E93',
    fontSize: 13,
    marginTop: 2,
  },
  duration: {
    color: '#8E8E93',
    fontSize: 13,
    marginRight: 8,
  },
  moreButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  moreIcon: {
    color: '#8E8E93',
    fontSize: 20,
  },
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContainer: {
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 16,
    width: '85%',
    maxWidth: 350,
  },
  menuHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#38383A',
    marginBottom: 8,
  },
  menuThumbnail: {
    width: 50,
    height: 50,
    borderRadius: 4,
  },
  menuHeaderInfo: {
    flex: 1,
    marginLeft: 12,
  },
  menuTitle: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  menuArtist: {
    color: '#8E8E93',
    fontSize: 12,
    marginTop: 2,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#38383A',
  },
  menuIcon: {
    marginRight: 14,
    width: 28,
    textAlign: 'center',
  },
  menuText: {
    color: '#FFF',
    fontSize: 15,
  },
  playlistOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  playlistContainer: {
    backgroundColor: '#1C1C1E',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '60%',
  },
  playlistHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#38383A',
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
    borderBottomColor: '#38383A',
  },
  newPlaylistIcon: {
    fontSize: 24,
    marginRight: 12,
    color: '#32D74B',
  },
  newPlaylistText: {
    color: '#32D74B',
    fontSize: 16,
    fontWeight: '500',
  },
  playlistList: {
    padding: 16,
    maxHeight: 300,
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
  createOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  createContainer: {
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 24,
    width: '85%',
    maxWidth: 350,
  },
  createTitle: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    color: '#8E8E93',
    fontSize: 12,
    marginBottom: 8,
  },
  inputWrapper: {
    backgroundColor: '#38383A',
    borderRadius: 8,
    padding: 14,
  },
  inputText: {
    color: '#FFF',
    fontSize: 16,
  },
  createActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 16,
  },
  cancelBtn: {
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  cancelBtnText: {
    color: '#8E8E93',
    fontSize: 16,
  },
  createBtn: {
    backgroundColor: '#32D74B',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 24,
  },
  createBtnText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default SongCard;
