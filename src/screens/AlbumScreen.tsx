import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  Image, StyleSheet, ActivityIndicator, StatusBar
} from 'react-native';
import Skeleton from '../components/Skeleton';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { usePlayer } from '../context/PlayerContext';
import { getPlaylistItems, Song } from '../lib/youtube';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ACCENT = '#C8FF00';
const SURFACE = 'rgba(255,255,255,0.06)';
const SURFACE_ELEVATED = 'rgba(255,255,255,0.09)';
const TEXT_PRIMARY = '#EEEEF2';
const TEXT_SECONDARY = '#6B6B80';

const AlbumScreen: React.FC<{ route: any; navigation: any }> = ({ route, navigation }) => {
  const { id } = route.params;
  const { playSong, playerState } = usePlayer();

  const [album, setAlbum] = useState<any>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => { loadAlbum(); }, [id]);

  const loadAlbum = async () => {
    try {
      setLoading(true);
      setIsOffline(false);

      const items = await getPlaylistItems(id, 50);
      setSongs(items);

      setAlbum({
        id,
        title: items[0]?.album || 'Album',
        artist: items[0]?.artist || 'Unknown Artist',
        thumbnail: items[0]?.thumbnail,
      });

    } catch (error) {
      console.warn('Network unavailable, fallback to local album data:', error);
      setIsOffline(true);

      const stored = await AsyncStorage.getItem('soundstream_downloads');

      if (stored) {
        const dls: Song[] = JSON.parse(stored);
        const matches = dls.filter(s => s.albumId === id);

        setSongs(matches);
        setAlbum({
          id,
          title: matches[0]?.album || 'Offline Album',
          artist: matches[0]?.artist || 'Offline Artist',
          thumbnail: matches[0]?.thumbnail || 'https://api.dicebear.com/7.x/avataaars/svg?seed=fallback'
        });
      } else {
        setSongs([]);
        setAlbum({
          id,
          title: 'Offline Album',
          artist: 'Offline Artist',
          thumbnail: 'https://api.dicebear.com/7.x/avataaars/svg?seed=fallback'
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePlayAll = () => { if (songs.length > 0) playSong(songs[0], songs); };

  if (loading) {
    return (
      <View style={[styles.container, { paddingTop: 60, paddingHorizontal: 20 }]}>
        <LinearGradient colors={['#0F0F14', '#0A0A0D']} style={StyleSheet.absoluteFill} />
        {/* Skeleton Hero */}
        <View style={{ alignItems: 'center', marginBottom: 30, marginTop: 40 }}>
          <Skeleton width={180} height={180} borderRadius={16} style={{ marginBottom: 16 }} />
          <Skeleton width={160} height={24} borderRadius={6} style={{ marginBottom: 8 }} />
          <Skeleton width={100} height={16} borderRadius={4} style={{ marginBottom: 20 }} />
          <Skeleton width={180} height={46} borderRadius={23} />
        </View>
        {/* Skeleton Rows */}
        <Skeleton width="100%" height={74} borderRadius={14} style={{ marginBottom: 8 }} />
        <Skeleton width="100%" height={74} borderRadius={14} style={{ marginBottom: 8 }} />
        <Skeleton width="100%" height={74} borderRadius={14} style={{ marginBottom: 8 }} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#0F0F14', '#0A0A0D']} style={StyleSheet.absoluteFill} />

      {/* Back Button */}
      <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
        <Ionicons name="arrow-back" size={22} color={TEXT_PRIMARY} />
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.albumWrapper}>
            <Image source={{ uri: album?.thumbnail }} style={styles.albumImage} />
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.6)']}
              style={StyleSheet.absoluteFillObject}
            />
          </View>
          <Text style={styles.title}>{album?.title}</Text>
          <Text style={styles.subtitle}>{album?.artist}</Text>
          <Text style={styles.meta}>{songs.length} songs</Text>
        </View>

        {/* Offline Banner */}
        {isOffline && (
          <View style={styles.offlineBanner}>
            <View style={styles.offlineDot} />
            <Text style={styles.offlineText}>Offline — showing downloaded songs</Text>
          </View>
        )}

        {/* Play All Button */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.playButton}
            onPress={handlePlayAll}
            disabled={songs.length === 0}
          >
            <Ionicons name="play" size={28} color="#000" />
          </TouchableOpacity>
        </View>

        {/* Songs List */}
        <View style={styles.list}>
          {songs.map((song, index) => {
            const isPlaying = playerState.currentSong?.id === song.id && playerState.isPlaying;
            return (
              <TouchableOpacity
                key={song.id}
                style={[styles.songItem, isPlaying && styles.playingItem]}
                onPress={() => playSong(song, songs)}
                activeOpacity={0.75}
              >
                <Text style={[styles.index, isPlaying && { color: ACCENT }]}>{index + 1}</Text>
                <View style={styles.songInfo}>
                  <Text style={[styles.songTitle, isPlaying && styles.playingText]} numberOfLines={1}>{song.title}</Text>
                  <Text style={styles.songArtist} numberOfLines={1}>{song.artist}</Text>
                </View>
                {isPlaying && <Ionicons name="volume-high" size={16} color={ACCENT} />}
              </TouchableOpacity>
            );
          })}
        </View>

      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0D' },

  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: TEXT_SECONDARY, fontSize: 13 },

  backBtn: {
    position: 'absolute',
    top: 60,
    left: 20,
    zIndex: 10,
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: SURFACE,
    justifyContent: 'center',
    alignItems: 'center',
  },

  scrollContent: { paddingBottom: 180 },

  hero: { alignItems: 'center', paddingTop: 140, paddingHorizontal: 20, marginBottom: 28 },
  albumWrapper: { width: 240, height: 240, borderRadius: 16, overflow: 'hidden', marginBottom: 18, shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  albumImage: { width: '100%', height: '100%' },
  title: { fontSize: 24, fontWeight: '800', color: TEXT_PRIMARY, textAlign: 'center', marginTop: 8 },
  subtitle: { color: TEXT_SECONDARY, marginTop: 4, fontSize: 14 },
  meta: { color: TEXT_SECONDARY, fontSize: 12, marginTop: 2 },

  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(200,255,0,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(200,255,0,0.15)',
  },
  offlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: ACCENT, marginRight: 8 },
  offlineText: { color: ACCENT, fontSize: 12, fontWeight: '600' },

  actionsRow: { alignItems: 'flex-end', paddingHorizontal: 20, marginBottom: 20 },
  playButton: { width: 60, height: 60, borderRadius: 30, backgroundColor: ACCENT, justifyContent: 'center', alignItems: 'center' },

  list: { paddingHorizontal: 16 },
  songItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginBottom: 8,
    backgroundColor: SURFACE,
  },
  playingItem: { backgroundColor: SURFACE_ELEVATED },
  index: { width: 32, color: TEXT_SECONDARY, fontSize: 13 },
  songInfo: { flex: 1 },
  songTitle: { color: TEXT_PRIMARY, fontSize: 15, fontWeight: '600' },
  songArtist: { color: TEXT_SECONDARY, fontSize: 12, marginTop: 2 },
  playingText: { color: ACCENT },
});

export default AlbumScreen;