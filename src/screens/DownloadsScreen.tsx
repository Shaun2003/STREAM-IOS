import React, { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View, Text, ScrollView, TouchableOpacity,
  Image, StyleSheet, Alert, StatusBar
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import { usePlayer } from '../context/PlayerContext';
import { Song } from '../types';

const ACCENT = '#C8FF00';
const SURFACE = 'rgba(255,255,255,0.06)';
const SURFACE_ELEVATED = 'rgba(255,255,255,0.09)';
const TEXT_PRIMARY = '#EEEEF2';
const TEXT_SECONDARY = '#6B6B80';

const DownloadsScreen: React.FC = () => {
  const { playSong, playerState } = usePlayer();
  const [downloads, setDownloads] = useState<Song[]>([]);

  useFocusEffect(
    useCallback(() => {
      loadDownloads();
    }, [])
  );

  const loadDownloads = async () => {
    const stored = await AsyncStorage.getItem('soundstream_downloads');
    if (stored) {
      setDownloads(JSON.parse(stored));
    }
  };

  const handleDelete = async (song: Song) => {
    Alert.alert(
      'Remove Download',
      `Remove "${song.title}" from downloads?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              const localUri =
                (song as any).localUri ||
                (FileSystem.documentDirectory + `audio_${song.videoId}.m4a`);
              const info = await FileSystem.getInfoAsync(localUri);
              if (info.exists) await FileSystem.deleteAsync(localUri, { idempotent: true });
            } catch (e) {
              console.warn('Could not delete local file:', e);
            }

            const updated = downloads.filter(s => s.id !== song.id);
            await AsyncStorage.setItem('soundstream_downloads', JSON.stringify(updated));
            setDownloads(updated);
          },
        },
      ]
    );
  };

  const totalMinutes = Math.floor(
    downloads.reduce((acc, s) => acc + (s.duration || 180), 0) / 60
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#0F0F14', '#0A0A0D']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.eyebrow}>OFFLINE</Text>
        <Text style={styles.title}>Downloads</Text>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{downloads.length}</Text>
          <Text style={styles.statLabel}>Songs</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{totalMinutes}</Text>
          <Text style={styles.statLabel}>Minutes</Text>
        </View>
      </View>

      {/* Content */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {downloads.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="download-outline" size={28} color="#3A3A4A" />
            </View>
            <Text style={styles.emptyTitle}>No downloads yet</Text>
            <Text style={styles.emptySubtitle}>
              Download songs to listen offline
            </Text>
          </View>
        ) : (
          downloads.map((song, index) => {
            const isPlaying =
              playerState.currentSong?.id === song.id &&
              playerState.isPlaying;

            return (
              <TouchableOpacity
                key={`download-${song.id}-${index}`}
                style={styles.songCard}
                onPress={() => playSong(song, downloads)}
                activeOpacity={0.85}
              >
                <Image source={{ uri: song.thumbnail }} style={styles.songImage} />

                <View style={styles.songInfo}>
                  <Text
                    style={[
                      styles.songTitle,
                      isPlaying && { color: ACCENT },
                    ]}
                    numberOfLines={1}
                  >
                    {song.title}
                  </Text>
                  <Text style={styles.songArtist} numberOfLines={1}>
                    {song.artist}
                  </Text>
                </View>

                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color={ACCENT}
                  style={{ marginRight: 10 }}
                />

                <TouchableOpacity onPress={() => handleDelete(song)}>
                  <Ionicons name="close" size={20} color={TEXT_SECONDARY} />
                </TouchableOpacity>
              </TouchableOpacity>
            );
          })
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
    paddingHorizontal: 20,
    paddingTop: 64,
    paddingBottom: 20,
  },

  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 3,
    color: ACCENT,
    marginBottom: 4,
  },

  title: {
    fontSize: 28,
    fontWeight: '800',
    color: TEXT_PRIMARY,
  },

  // Stats
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 20,
  },

  statCard: {
    flex: 1,
    backgroundColor: SURFACE,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },

  statNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: ACCENT,
  },

  statLabel: {
    color: TEXT_SECONDARY,
    fontSize: 12,
    marginTop: 4,
  },

  // Scroll
  scrollContent: {
    paddingBottom: 180,
  },

  // Song
  songCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 10,
    padding: 10,
    borderRadius: 14,
    backgroundColor: SURFACE,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },

  songImage: {
    width: 52,
    height: 52,
    borderRadius: 10,
    marginRight: 12,
  },

  songInfo: {
    flex: 1,
  },

  songTitle: {
    color: TEXT_PRIMARY,
    fontSize: 14,
    fontWeight: '600',
  },

  songArtist: {
    color: TEXT_SECONDARY,
    fontSize: 12,
    marginTop: 2,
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

export default DownloadsScreen;