import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert, StatusBar
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import SongCard from '../components/SongCard';

const ACCENT = '#C8FF00';
const SURFACE = 'rgba(255,255,255,0.06)';
const SURFACE_ELEVATED = 'rgba(255,255,255,0.09)';
const TEXT_PRIMARY = '#EEEEF2';
const TEXT_SECONDARY = '#6B6B80';

const PlaylistScreen: React.FC<{ navigation: any, route: any }> = ({ navigation, route }) => {
  const { playlists, removeFromPlaylist } = useLibrary();
  const { playSong } = usePlayer();

  const playlistId = route.params?.id;
  const playlist = playlists.find(p => p.id === playlistId);

  if (!playlist) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Playlist Not Found</Text>
      </View>
    );
  }

  const handlePlayAll = () => {
    if (playlist.songs.length > 0) {
      playSong(playlist.songs[0], playlist.songs);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#0F0F14', '#0A0A0D']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={18} color={TEXT_PRIMARY} />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Playlist</Text>

        <View style={{ width: 40 }} />
      </View>

      {/* Hero */}
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <Ionicons name="musical-notes" size={42} color={ACCENT} />
        </View>

        <Text style={styles.title}>{playlist.name}</Text>
        <Text style={styles.subtitle}>{playlist.songs.length} songs</Text>
      </View>

      {/* Actions */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={[
            styles.playButton,
            playlist.songs.length === 0 && { opacity: 0.4 }
          ]}
          onPress={handlePlayAll}
          disabled={playlist.songs.length === 0}
        >
          <Ionicons name="play" size={20} color="#000" />
          <Text style={styles.playText}>Play All</Text>
        </TouchableOpacity>
      </View>

      {/* Songs */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {playlist.songs.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="headset-outline" size={28} color="#3A3A4A" />
            </View>
            <Text style={styles.emptyTitle}>Empty playlist</Text>
            <Text style={styles.emptySubtitle}>
              Add songs to start listening
            </Text>
          </View>
        ) : (
          playlist.songs.map((song, index) => (
            <View key={`playlist-${song.id}-${index}`} style={styles.songRow}>
              <View style={{ flex: 1 }}>
                <SongCard
                  song={song}
                  navigation={navigation}
                />
              </View>

              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => {
                  Alert.alert(
                    'Remove Song',
                    'Remove this song from the playlist?',
                    [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Remove',
                        style: 'destructive',
                        onPress: () => removeFromPlaylist(playlist.id, song.id)
                      }
                    ]
                  );
                }}
              >
                <Ionicons name="close" size={18} color={TEXT_SECONDARY} />
              </TouchableOpacity>
            </View>
          ))
        )}

        <View style={{ height: 140 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0D',
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 64,
    paddingBottom: 20,
  },

  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: SURFACE,
    justifyContent: 'center',
    alignItems: 'center',
  },

  headerTitle: {
    color: TEXT_PRIMARY,
    fontSize: 16,
    fontWeight: '700',
  },

  // Hero
  hero: {
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
  },

  heroIcon: {
    width: 90,
    height: 90,
    borderRadius: 22,
    backgroundColor: SURFACE_ELEVATED,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(200,255,0,0.2)',
  },

  title: {
    fontSize: 22,
    fontWeight: '800',
    color: TEXT_PRIMARY,
  },

  subtitle: {
    color: TEXT_SECONDARY,
    fontSize: 13,
    marginTop: 4,
  },

  // Actions
  actionsRow: {
    paddingHorizontal: 20,
    marginBottom: 10,
  },

  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: ACCENT,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    gap: 8,
  },

  playText: {
    color: '#000',
    fontWeight: '700',
    fontSize: 13,
  },

  // Scroll
  scrollContent: {
    paddingBottom: 180,
  },

  // Songs
  songRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  deleteButton: {
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Empty
  emptyState: {
    alignItems: 'center',
    paddingVertical: 64,
    paddingHorizontal: 32,
  },

  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: SURFACE,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },

  emptyTitle: {
    color: TEXT_PRIMARY,
    fontSize: 16,
    fontWeight: '700',
    marginTop: 16,
  },

  emptySubtitle: {
    color: TEXT_SECONDARY,
    fontSize: 13,
    marginTop: 6,
    textAlign: 'center',
  },
});

export default PlaylistScreen;