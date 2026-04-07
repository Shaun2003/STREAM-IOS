import React from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, StatusBar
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

const LikedSongsScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { likedSongs } = useLibrary();
  const { playSong } = usePlayer();

  const handlePlayAll = () => {
    if (likedSongs.length > 0) {
      playSong(likedSongs[0], likedSongs);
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

        <Text style={styles.headerTitle}>Liked Songs</Text>

        <View style={{ width: 40 }} />
      </View>

      {/* Hero */}
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <Ionicons name="heart" size={42} color={ACCENT} />
        </View>

        <View style={styles.heroInfo}>
          <Text style={styles.title}>Liked Songs</Text>
          <Text style={styles.subtitle}>{likedSongs.length} songs</Text>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={[styles.playButton, likedSongs.length === 0 && { opacity: 0.4 }]}
          onPress={handlePlayAll}
          disabled={likedSongs.length === 0}
          activeOpacity={0.85}
        >
          <Ionicons name="play" size={20} color="#000" />
          <Text style={styles.playText}>Play All</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {likedSongs.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="heart-dislike-outline" size={28} color="#3A3A4A" />
            </View>
            <Text style={styles.emptyTitle}>No liked songs yet</Text>
            <Text style={styles.emptySubtitle}>Songs you like will appear here</Text>
          </View>
        ) : (
          likedSongs.map((song, index) => (
            <SongCard
              key={`${song.id}-${index}`}
              song={song}
              navigation={navigation}
            />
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
    gap: 16,
  },

  heroIcon: {
    width: 72,
    height: 72,
    borderRadius: 18,
    backgroundColor: SURFACE_ELEVATED,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(200,255,0,0.2)',
  },

  heroInfo: {
    flex: 1,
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

export default LikedSongsScreen;