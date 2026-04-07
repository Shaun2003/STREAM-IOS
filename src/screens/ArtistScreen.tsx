import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, StyleSheet, ActivityIndicator, StatusBar } from 'react-native';
import Skeleton from '../components/Skeleton';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { usePlayer } from '../context/PlayerContext';
import { getChannelDetails, searchAll, Song } from '../lib/youtube';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ACCENT = '#C8FF00';
const SURFACE = 'rgba(255,255,255,0.06)';
const TEXT_PRIMARY = '#EEEEF2';
const TEXT_SECONDARY = '#6B6B80';

const ArtistScreen: React.FC<{ route: any; navigation: any }> = ({ route, navigation }) => {
  const { id, artistName } = route.params;
  const { playSong, playerState } = usePlayer();

  const [artist, setArtist] = useState<any>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [albums, setAlbums] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    loadArtist();
  }, [id, artistName]);

  const loadArtist = async () => {
    try {
      setLoading(true);
      setIsOffline(false);
      const [artistDetails, results] = await Promise.all([
        getChannelDetails(id),
        searchAll(artistName ? `${artistName}` : "popular artist track", 30),
      ]);
      const mergedArtist = { ...artistDetails, name: artistName || artistDetails.name };
      setArtist(mergedArtist);
      setSongs(results.songs);
      setAlbums(results.albums);
    } catch (error) {
      console.warn('Network unavailable, fallback to local artist data:', error);
      setIsOffline(true);

      setArtist({
        id,
        name: artistName || 'Offline Artist',
        thumbnail: 'https://api.dicebear.com/7.x/avataaars/svg?seed=fallback',
      });

      const stored = await AsyncStorage.getItem('soundstream_downloads');
      if (stored) {
        const dls: Song[] = JSON.parse(stored);
        const matches = dls.filter(
          s =>
            (s.artist && artistName && s.artist.toLowerCase().includes(artistName.toLowerCase())) ||
            s.artistId === id
        );
        setSongs(matches);
      } else {
        setSongs([]);
      }
      setAlbums([]);
    } finally {
      setLoading(false);
    }
  };

  const handlePlayAll = () => {
    if (songs.length > 0) playSong(songs[0], songs);
  };

  if (loading) {
    return (
      <View style={[styles.container, { paddingTop: 60, paddingHorizontal: 20 }]}>
        <LinearGradient colors={['#0F0F14', '#0A0A0D']} style={StyleSheet.absoluteFill} />
        <View style={{ alignItems: 'center', marginBottom: 30, marginTop: 40 }}>
          <Skeleton width={140} height={140} borderRadius={70} style={{ marginBottom: 16 }} />
          <Skeleton width={160} height={24} borderRadius={6} style={{ marginBottom: 8 }} />
          <Skeleton width={100} height={16} borderRadius={4} />
        </View>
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
      <TouchableOpacity style={styles.header} onPress={() => navigation.goBack()}>
        <Ionicons name="arrow-back" size={28} color={ACCENT} />
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Artist Hero */}
        <View style={styles.hero}>
          <Image source={{ uri: artist?.thumbnail }} style={styles.artistImage} />
          <Text style={styles.title}>{artist?.name}</Text>
          {artist?.subscriberCount && (
            <Text style={styles.subtitle}>
              {parseInt(artist.subscriberCount).toLocaleString()} Monthly Listeners
            </Text>
          )}
        </View>

        {/* Offline Banner */}
        {isOffline && (
          <View style={styles.offlineBanner}>
            <View style={styles.offlineDot} />
            <Text style={styles.offlineBannerText}>Offline — showing downloaded songs only</Text>
          </View>
        )}

        {/* Play Button */}
        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.playButton} onPress={handlePlayAll} disabled={songs.length === 0}>
            <Ionicons name="play" size={32} color="#000" style={{ marginLeft: 2 }} />
          </TouchableOpacity>
        </View>

        {/* Albums */}
        {albums.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Albums & EPs</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScrollContent}>
              {albums.slice(0, 10).map((album, index) => (
                <TouchableOpacity
                  key={`album-${album.id}-${index}`}
                  style={styles.albumCard}
                  onPress={() => navigation.navigate('Album', { id: album.id })}
                >
                  <Image source={{ uri: album.thumbnail }} style={styles.albumImage} />
                  <Text style={styles.albumTitle} numberOfLines={1}>
                    {album.title}
                  </Text>
                  <Text style={styles.albumArtist} numberOfLines={1}>
                    {album.artist}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Songs */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Popular Releases</Text>
          {songs.map((song, index) => {
            const isPlaying = playerState.currentSong?.id === song.id && playerState.isPlaying;
            return (
              <TouchableOpacity key={song.id} style={styles.songItem} onPress={() => playSong(song, songs)}>
                <Text style={styles.index}>{index + 1}</Text>
                <Image source={{ uri: song.thumbnail }} style={styles.songImage} />
                <View style={styles.songInfo}>
                  <Text style={[styles.songTitle, isPlaying && styles.playingText]} numberOfLines={1}>
                    {song.title}
                  </Text>
                  <Text style={styles.songArtist} numberOfLines={1}>
                    {song.artist}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0D' },
  scrollContent: { paddingBottom: 180 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' },

  header: { padding: 16, paddingTop: 60, paddingBottom: 0 },

  hero: { alignItems: 'center', padding: 20 },
  artistImage: {
    width: 180,
    height: 180,
    borderRadius: 90,
    marginBottom: 16,
    elevation: 15,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 10,
  },
  title: { fontSize: 26, fontWeight: '800', color: TEXT_PRIMARY, textAlign: 'center' },
  subtitle: { color: TEXT_SECONDARY, fontSize: 13, marginTop: 4 },

  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(200,255,0,0.06)',
    marginHorizontal: 20,
    marginBottom: 16,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(200,255,0,0.15)',
    gap: 10,
  },
  offlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: ACCENT },
  offlineBannerText: { flex: 1, color: ACCENT, fontSize: 12, fontWeight: '600' },

  actionsRow: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 24, paddingBottom: 16 },
  playButton: { backgroundColor: ACCENT, width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', elevation: 5 },

  section: { marginBottom: 32 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: TEXT_PRIMARY, paddingHorizontal: 20, marginBottom: 12 },
  hScrollContent: { paddingHorizontal: 20, gap: 14 },

  albumCard: { alignItems: 'center', width: 140 },
  albumImage: { width: 140, height: 140, borderRadius: 12, marginBottom: 8 },
  albumTitle: { color: TEXT_PRIMARY, fontSize: 14, fontWeight: '700', width: 140 },
  albumArtist: { color: TEXT_SECONDARY, fontSize: 12, width: 140 },

  songItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10, gap: 12 },
  index: { color: TEXT_SECONDARY, width: 24, fontSize: 14 },
  songImage: { width: 48, height: 48, borderRadius: 8 },
  songInfo: { flex: 1 },
  songTitle: { color: TEXT_PRIMARY, fontSize: 15, fontWeight: '600' },
  playingText: { color: ACCENT },
  songArtist: { color: TEXT_SECONDARY, fontSize: 12 },
});

export default ArtistScreen;