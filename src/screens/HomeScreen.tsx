import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, StyleSheet, ActivityIndicator, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { getPopularMusic, getMusicCategories, searchSongs, searchAlbums, Song } from '../lib/youtube';
import SongCard from '../components/SongCard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Skeleton from '../components/Skeleton';

const HomeScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { playerState, playSong, recentlyPlayed } = usePlayer();
  const { likedSongs } = useLibrary();

  const [popularSongs, setPopularSongs] = useState<Song[]>([]);
  const [albumsForMe, setAlbumsForMe] = useState<any[]>([]);
  const [communityAlbums, setCommunityAlbums] = useState<any[]>([]);
  const [newReleases, setNewReleases] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [downloads, setDownloads] = useState<Song[]>([]);

  useEffect(() => {
    loadContent();
  }, []);

  // ─── ALL ORIGINAL LOGIC PRESERVED ────────────────────────────────────────────
  const loadContent = async () => {
    try {
      setLoading(true);
      const stored = await AsyncStorage.getItem('soundstream_downloads');
      if (stored) setDownloads(JSON.parse(stored));

      const [popular, recAlbums, commPlaylists, releases] = await Promise.all([
        getPopularMusic(20),
        searchAlbums('recommended albums 2026', 10),
        searchAlbums('playlist community favorites hits', 10),
        searchAlbums('latest official music album', 10),
      ]);

      setPopularSongs(popular);
      setAlbumsForMe(recAlbums);
      setCommunityAlbums(commPlaylists);
      setNewReleases(releases);
      setIsOffline(false);
    } catch (error) {
      console.warn('Network unavailable, switching to offline mode:', error);
      setIsOffline(true);
      const stored = await AsyncStorage.getItem('soundstream_downloads');
      if (stored) setDownloads(JSON.parse(stored));
    } finally {
      setLoading(false);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const handlePlaySong = (song: Song, queue?: Song[]) => {
    playSong(song, queue);
  };
  // ─────────────────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />
        <LinearGradient colors={['#0F0F14', '#0A0A0D']} style={StyleSheet.absoluteFill} />
        <View style={{ paddingHorizontal: 20, paddingTop: 60 }}>
          <Skeleton width={120} height={14} borderRadius={4} style={{ marginBottom: 8 }} />
          <Skeleton width={200} height={28} borderRadius={6} style={{ marginBottom: 36 }} />

          <Skeleton width={150} height={20} borderRadius={6} style={{ marginBottom: 16 }} />
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 36 }}>
            <Skeleton width={110} height={140} borderRadius={8} />
            <Skeleton width={110} height={140} borderRadius={8} />
            <Skeleton width={110} height={140} borderRadius={8} />
          </View>

          <Skeleton width={150} height={20} borderRadius={6} style={{ marginBottom: 16 }} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Skeleton width={140} height={180} borderRadius={8} />
            <Skeleton width={140} height={180} borderRadius={8} />
          </View>
        </View>
      </View>
    );
  }

  // ─── OFFLINE MODE ─────────────────────────────────────────────────────────────
  if (isOffline) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />
        <LinearGradient colors={['#0F0F14', '#0A0A0D']} style={StyleSheet.absoluteFill} />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 180 }}>
          <Header greeting={getGreeting()} onSettingsPress={() => navigation.navigate('Settings')} />

          {/* Offline Banner */}
          <View style={styles.offlineBanner}>
            <View style={styles.offlineDot} />
            <Text style={styles.offlineBannerText}>Offline — playing downloaded songs only</Text>
            <TouchableOpacity onPress={loadContent} style={styles.offlineRefresh}>
              <Ionicons name="refresh-outline" size={16} color="#C8FF00" />
            </TouchableOpacity>
          </View>

          {recentlyPlayed.length > 0 && (
            <SectionBlock title="Recently Played">
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScrollContent}>
                {recentlyPlayed.slice(0, 10).map((song, index) => (
                  <SongTile
                    key={`recent-off-${song.id}-${index}`}
                    song={song}
                    onPress={() => handlePlaySong(song, recentlyPlayed)}
                    isPlayingThis={playerState.currentSong?.id === song.id && playerState.isPlaying}
                  />
                ))}
              </ScrollView>
            </SectionBlock>
          )}

          <SectionBlock
            title="Downloads"
            action={{ label: 'See all', onPress: () => navigation.navigate('Downloads') }}
          >
            {downloads.length === 0 ? (
              <View style={styles.emptyState}>
                <View style={styles.emptyIcon}>
                  <Ionicons name="download-outline" size={28} color="#3A3A4A" />
                </View>
                <Text style={styles.emptyTitle}>No downloads yet</Text>
                <Text style={styles.emptySubtitle}>Save songs while online to play them here</Text>
              </View>
            ) : (
              <View style={styles.songListContainer}>
                {downloads.map((song, index) => (
                  <SongCard key={`dl-${song.id}-${index}`} song={song} navigation={navigation} />
                ))}
              </View>
            )}
          </SectionBlock>
        </ScrollView>
      </View>
    );
  }

  // ─── ONLINE MODE ──────────────────────────────────────────────────────────────
  const gridItems = ([
    { id: 'liked', title: 'Liked Songs', image: 'https://misc.scdn.co/liked-songs/liked-songs-300.png', type: 'system', action: () => navigation.navigate('Liked') },
    { id: 'downloads', title: 'Downloads', image: 'https://cdn.iconscout.com/icon/free/png-256/free-download-2678696-2225471.png', type: 'system', action: () => navigation.navigate('Downloads') },
    ...(recentlyPlayed.length > 0 ? recentlyPlayed : popularSongs).slice(0, 4).map(s => ({ id: s.id, title: s.title, image: s.thumbnail, type: 'song', data: s }))
  ] as any[]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#0F0F14', '#0A0A0D']} style={StyleSheet.absoluteFill} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 180 }}>
        <Header greeting={getGreeting()} onSettingsPress={() => navigation.navigate('Settings')} />

        {/* Quick Access Grid */}
        <View style={styles.gridContainer}>
          {gridItems.map((item, index) => (
            <TouchableOpacity
              key={`grid-${item.id}-${index}`}
              style={[styles.gridCard, index % 2 === 0 ? styles.gridCardLeft : styles.gridCardRight]}
              onPress={() => item.type === 'system' ? item.action() : handlePlaySong(item.data, popularSongs)}
              activeOpacity={0.75}
            >
              <Image source={{ uri: item.image }} style={styles.gridImage} />
              <View style={styles.gridTextContainer}>
                <Text style={styles.gridTitle} numberOfLines={2}>{item.title}</Text>
              </View>
              {item.type === 'system' && (
                <View style={styles.gridPlayBtn}>
                  <Ionicons name="play" size={10} color="#0A0A0D" />
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Recently Played */}
        {recentlyPlayed.length > 0 && (
          <SectionBlock title="Recently Played">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScrollContent}>
              {recentlyPlayed.slice(0, 10).map((song, index) => (
                <SongTile
                  key={`recent-${song.id}-${index}`}
                  song={song}
                  onPress={() => handlePlaySong(song, recentlyPlayed)}
                  isPlayingThis={playerState.currentSong?.id === song.id && playerState.isPlaying}
                />
              ))}
            </ScrollView>
          </SectionBlock>
        )}

        {/* Albums for me */}
        {albumsForMe.length > 0 && (
          <SectionBlock title="Albums for You">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScrollContent}>
              {albumsForMe.map((album, index) => (
                <AlbumTile key={`album1-${album.id}-${index}`} album={album} onPress={() => navigation.navigate('Album', { id: album.id })} />
              ))}
            </ScrollView>
          </SectionBlock>
        )}

        {/* From the community */}
        {communityAlbums.length > 0 && (
          <SectionBlock title="From the Community">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScrollContent}>
              {communityAlbums.map((album, index) => (
                <AlbumTile key={`album2-${album.id}-${index}`} album={album} onPress={() => navigation.navigate('Album', { id: album.id })} />
              ))}
            </ScrollView>
          </SectionBlock>
        )}

        {/* New Releases */}
        {newReleases.length > 0 && (
          <SectionBlock title="New Releases">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScrollContent}>
              {newReleases.map((album, index) => (
                <AlbumTile key={`album3-${album.id}-${index}`} album={album} onPress={() => navigation.navigate('Album', { id: album.id })} large />
              ))}
            </ScrollView>
          </SectionBlock>
        )}

        {/* All Hits */}
        {popularSongs.length > 0 && (
          <SectionBlock title="All Hits">
            <View style={styles.songListContainer}>
              {popularSongs.slice(0, 15).map((song, index) => (
                <SongCard key={`pophits-${song.id}-${index}`} song={song} navigation={navigation} />
              ))}
            </View>
          </SectionBlock>
        )}
      </ScrollView>
    </View>
  );
};

// ─── SUB-COMPONENTS ───────────────────────────────────────────────────────────

const Header: React.FC<{ greeting: string; onSettingsPress: () => void }> = ({ greeting, onSettingsPress }) => (
  <View style={styles.header}>
    <View>
      <Text style={styles.headerEyebrow}>SEAN STREAM</Text>
      <Text style={styles.greeting}>{greeting}</Text>
    </View>
    <TouchableOpacity onPress={onSettingsPress} style={styles.avatarWrapper} activeOpacity={0.8}>
      <Image source={{ uri: 'https://api.dicebear.com/7.x/avataaars/svg?seed=user' }} style={styles.avatar} />
    </TouchableOpacity>
  </View>
);

const SectionBlock: React.FC<{
  title: string;
  children: React.ReactNode;
  action?: { label: string; onPress: () => void };
}> = ({ title, children, action }) => (
  <View style={styles.section}>
    <View style={styles.sectionHeaderRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action && (
        <TouchableOpacity onPress={action.onPress} activeOpacity={0.7}>
          <Text style={styles.seeAllText}>{action.label}</Text>
        </TouchableOpacity>
      )}
    </View>
    {children}
  </View>
);

const SongTile: React.FC<{ song: Song; onPress: () => void; isPlayingThis?: boolean }> = ({ song, onPress, isPlayingThis }) => (
  <TouchableOpacity style={styles.songTile} onPress={onPress} activeOpacity={0.75}>
    <View style={styles.songTileImageWrap}>
      <Image source={{ uri: song.thumbnail }} style={styles.songTileImage} />
      {isPlayingThis ? (
        <View style={[styles.songTilePlayOverlay, { backgroundColor: 'rgba(0,0,0,0.6)' }]}>
          <Ionicons name="stats-chart" size={16} color="#C8FF00" />
        </View>
      ) : (
        <View style={styles.songTilePlayOverlay}>
          <Ionicons name="play" size={14} color="#fff" />
        </View>
      )}
    </View>
    <Text style={styles.songTileTitle} numberOfLines={1}>{song.title}</Text>
    <Text style={styles.songTileArtist} numberOfLines={1}>{song.artist}</Text>
  </TouchableOpacity>
);

const AlbumTile: React.FC<{ album: any; onPress: () => void; large?: boolean }> = ({ album, onPress, large }) => (
  <TouchableOpacity style={[styles.albumTile, large && styles.albumTileLarge]} onPress={onPress} activeOpacity={0.75}>
    <View style={styles.albumImageWrap}>
      <Image source={{ uri: album.thumbnail }} style={[styles.albumImage, large && styles.albumImageLarge]} />
    </View>
    <Text style={styles.albumTitle} numberOfLines={1}>{album.title}</Text>
    <Text style={styles.albumArtist} numberOfLines={1}>{album.artist}</Text>
  </TouchableOpacity>
);

// ─── STYLES ───────────────────────────────────────────────────────────────────

const ACCENT = '#C8FF00';
const SURFACE = 'rgba(255,255,255,0.06)';
const SURFACE_ELEVATED = 'rgba(255,255,255,0.09)';
const TEXT_PRIMARY = '#EEEEF2';
const TEXT_SECONDARY = '#6B6B80';
const TEXT_MUTED = '#3D3D50';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0D',
  },

  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingLogo: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: SURFACE_ELEVATED,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(200,255,0,0.2)',
  },
  loadingText: {
    color: TEXT_SECONDARY,
    marginTop: 14,
    fontSize: 13,
    letterSpacing: 0.4,
    fontWeight: '500',
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    paddingTop: 64,
    paddingBottom: 24,
  },
  headerEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 3,
    color: ACCENT,
    marginBottom: 4,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '800',
    color: TEXT_PRIMARY,
    letterSpacing: -0.5,
  },
  avatarWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: ACCENT,
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
    backgroundColor: SURFACE,
  },

  // Offline Banner
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(200,255,0,0.06)',
    marginHorizontal: 20,
    marginBottom: 24,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(200,255,0,0.15)',
    gap: 10,
  },
  offlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: ACCENT,
  },
  offlineBannerText: {
    flex: 1,
    color: ACCENT,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  offlineRefresh: {
    padding: 2,
  },

  // Grid
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 36,
  },
  gridCard: {
    width: '48%',
    backgroundColor: SURFACE,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  gridCardLeft: {
    marginRight: 'auto',
  },
  gridCardRight: {
    marginLeft: 'auto',
  },
  gridImage: {
    width: 52,
    height: 52,
  },
  gridTextContainer: {
    flex: 1,
    paddingHorizontal: 10,
  },
  gridTitle: {
    color: TEXT_PRIMARY,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 16,
    letterSpacing: 0.1,
  },
  gridPlayBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: ACCENT,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },

  // Sections
  section: {
    marginBottom: 36,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: TEXT_PRIMARY,
    letterSpacing: -0.3,
  },
  seeAllText: {
    color: ACCENT,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  hScrollContent: {
    paddingHorizontal: 20,
    gap: 14,
  },
  songListContainer: {
    paddingHorizontal: 20,
  },

  // Song Tile
  songTile: {
    width: 130,
  },
  songTileImageWrap: {
    position: 'relative',
    marginBottom: 9,
  },
  songTileImage: {
    width: 130,
    height: 130,
    borderRadius: 10,
    backgroundColor: SURFACE,
  },
  songTilePlayOverlay: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: ACCENT,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: ACCENT,
    shadowOpacity: 0.5,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  songTileTitle: {
    color: TEXT_PRIMARY,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 16,
    letterSpacing: 0.1,
  },
  songTileArtist: {
    color: TEXT_SECONDARY,
    fontSize: 11,
    marginTop: 3,
    fontWeight: '500',
  },

  // Album Tile
  albumTile: {
    width: 144,
  },
  albumTileLarge: {
    width: 170,
  },
  albumImageWrap: {
    marginBottom: 9,
  },
  albumImage: {
    width: 144,
    height: 144,
    borderRadius: 10,
    backgroundColor: SURFACE,
  },
  albumImageLarge: {
    width: 170,
    height: 170,
  },
  albumTitle: {
    color: TEXT_PRIMARY,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 16,
    letterSpacing: 0.1,
  },
  albumArtist: {
    color: TEXT_SECONDARY,
    fontSize: 11,
    marginTop: 3,
    fontWeight: '500',
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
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
    letterSpacing: -0.2,
  },
  emptySubtitle: {
    color: TEXT_SECONDARY,
    fontSize: 13,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 19,
    fontWeight: '500',
  },
});

export default HomeScreen;