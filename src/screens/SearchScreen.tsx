import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, Image, StyleSheet, ActivityIndicator, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { usePlayer } from '../context/PlayerContext';
import { searchAll, Song } from '../lib/youtube';
import SongCard from '../components/SongCard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Skeleton from '../components/Skeleton';

type Artist = { id: string; name: string; thumbnail: string; description: string };
type Album = { id: string; title: string; artist: string; artistId: string; thumbnail: string };

const ACCENT = '#C8FF00';
const SURFACE = 'rgba(255,255,255,0.06)';
const SURFACE_ELEVATED = 'rgba(255,255,255,0.09)';
const TEXT_PRIMARY = '#EEEEF2';
const TEXT_SECONDARY = '#6B6B80';

const GENRE_COLORS = [
  '#7B2FBE', '#BE2F5B', '#2F7BBE', '#BE7B2F',
  '#2FBE7B', '#BE2F2F', '#2F2FBE', '#7BBE2F',
];

const SearchScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { playSong } = usePlayer();
  const [query, setQuery] = useState('');
  const [songs, setSongs] = useState<Song[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const loadRecents = async () => {
      const stored = await AsyncStorage.getItem('soundstream_recent_searches');
      if (stored) setRecentSearches(JSON.parse(stored));
    };
    loadRecents();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.trim()) handleSearch(query);
    }, 500);
    return () => clearTimeout(timer);
  }, [query]);

  // ─── ALL ORIGINAL LOGIC PRESERVED ──────────────────────────────────────────
  const handleSearch = async (searchQuery: string) => {
    try {
      setLoading(true);
      setHasSearched(true);
      setIsOffline(false);

      if (searchQuery.trim().length > 1) {
        const stored = await AsyncStorage.getItem('soundstream_recent_searches');
        let recents = stored ? JSON.parse(stored) : [];
        recents = [searchQuery, ...recents.filter((q: string) => q !== searchQuery)].slice(0, 8);
        await AsyncStorage.setItem('soundstream_recent_searches', JSON.stringify(recents));
        setRecentSearches(recents);
      }

      const results = await searchAll(searchQuery, 15);
      setSongs(results.songs);
      setArtists(results.artists);
      setAlbums(results.albums);
    } catch (error) {
      console.warn('Network unavailable, switching to local search:', error);
      setIsOffline(true);

      const stored = await AsyncStorage.getItem('soundstream_downloads');
      if (stored) {
        const dls: Song[] = JSON.parse(stored);
        const lowerQ = searchQuery.toLowerCase();
        const matches = dls.filter(s => s.title.toLowerCase().includes(lowerQ) || s.artist.toLowerCase().includes(lowerQ));
        setSongs(matches);
      } else {
        setSongs([]);
      }
      setArtists([]);
      setAlbums([]);
    } finally {
      setLoading(false);
    }
  };

  const clearRecentSearches = async () => {
    await AsyncStorage.removeItem('soundstream_recent_searches');
    setRecentSearches([]);
  };
  // ───────────────────────────────────────────────────────────────────────────

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#0F0F14', '#0A0A0D']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>SEAN STREAM</Text>
          <Text style={styles.title}>Search</Text>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={[styles.searchWrapper, focused && styles.searchWrapperFocused]}>
          <Ionicons name="search" size={18} color={focused ? ACCENT : TEXT_SECONDARY} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Artists, songs, albums..."
            placeholderTextColor={TEXT_SECONDARY}
            value={query}
            onChangeText={setQuery}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => { setQuery(''); setHasSearched(false); }} style={styles.clearX}>
              <Ionicons name="close-circle" size={18} color={TEXT_SECONDARY} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Content */}
    {loading ? (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Skeleton width="100%" height={74} borderRadius={14} style={{ marginBottom: 8 }} />
          <Skeleton width="100%" height={74} borderRadius={14} style={{ marginBottom: 8 }} />
          <Skeleton width="100%" height={74} borderRadius={14} style={{ marginBottom: 8 }} />
          <Skeleton width="100%" height={74} borderRadius={14} style={{ marginBottom: 8 }} />
        </ScrollView>
      ) : isOffline ? (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.offlineBanner}>
            <View style={styles.offlineDot} />
            <Text style={styles.offlineBannerText}>Offline — searching your downloads</Text>
          </View>
          {songs.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Local Matches</Text>
              {songs.map((song, index) => (
                <SongCard key={`local-song-${song.id}-${index}`} song={song} navigation={navigation} />
              ))}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Ionicons name="search-outline" size={28} color="#3A3A4A" />
              </View>
              <Text style={styles.emptyTitle}>No matches found</Text>
              <Text style={styles.emptySubtitle}>Try a different search while offline</Text>
            </View>
          )}
        </ScrollView>
      ) : !hasSearched ? (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

          {/* Recent Searches */}
          {recentSearches.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Recent</Text>
                <TouchableOpacity onPress={clearRecentSearches}>
                  <Text style={styles.actionText}>Clear</Text>
                </TouchableOpacity>
              </View>
              {recentSearches.map((item, index) => (
                <TouchableOpacity
                  key={`recent-${index}`}
                  style={styles.recentItem}
                  onPress={() => { setQuery(item); handleSearch(item); }}
                  activeOpacity={0.7}
                >
                  <View style={styles.recentIconWrap}>
                    <Ionicons name="time-outline" size={16} color={TEXT_SECONDARY} />
                  </View>
                  <Text style={styles.recentItemText}>{item}</Text>
                  <Ionicons name="arrow-up-outline" size={14} color={TEXT_SECONDARY} style={{ transform: [{ rotate: '45deg' }] }} />
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Trending */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Trending</Text>
            <View style={styles.pillRow}>
              {['Global Top 50', 'Viral Hits', 'Lo-Fi Beats', 'Amapiano', 'New Music Friday'].map((trend, index) => (
                <TouchableOpacity
                  key={`trend-${index}`}
                  style={styles.pill}
                  onPress={() => { setQuery(trend); handleSearch(trend); }}
                  activeOpacity={0.75}
                >
                  <Text style={styles.pillText}>{trend}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Browse All */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Browse All</Text>
            <View style={styles.genreGrid}>
              {['Pop', 'Rock', 'Hip Hop', 'Electronic', 'Jazz', 'Classical', 'Country', 'R&B'].map((genre, index) => (
                <TouchableOpacity
                  key={`genre-${index}`}
                  style={[styles.genreCard, { backgroundColor: GENRE_COLORS[index % GENRE_COLORS.length] }]}
                  onPress={() => setQuery(genre)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.genreText}>{genre}</Text>
                  <View style={styles.genreAccent} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

          {songs.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Songs</Text>
              {songs.slice(0, 10).map((song, index) => (
                <SongCard key={`song-${song.id}-${index}`} song={song} navigation={navigation} />
              ))}
            </View>
          )}

          {artists.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Artists</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScrollContent}>
                {artists.slice(0, 5).map((artist, index) => (
                  <TouchableOpacity
                    key={`artist-${artist.id}-${index}`}
                    style={styles.artistCard}
                    onPress={() => navigation.navigate('Artist', { id: artist.id, artistName: artist.name })}
                    activeOpacity={0.75}
                  >
                    <Image source={{ uri: artist.thumbnail }} style={styles.artistImage} />
                    <Text style={styles.artistName} numberOfLines={1}>{artist.name}</Text>
                    <Text style={styles.artistLabel}>Artist</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {albums.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Albums</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScrollContent}>
                {albums.slice(0, 5).map((album, index) => (
                  <TouchableOpacity
                    key={`album-${album.id}-${index}`}
                    style={styles.albumCard}
                    onPress={() => navigation.navigate('Album', { id: album.id })}
                    activeOpacity={0.75}
                  >
                    <Image source={{ uri: album.thumbnail }} style={styles.albumImage} />
                    <Text style={styles.albumTitle} numberOfLines={1}>{album.title}</Text>
                    <Text style={styles.albumArtist} numberOfLines={1}>{album.artist}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {songs.length === 0 && artists.length === 0 && albums.length === 0 && (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Ionicons name="search-outline" size={28} color="#3A3A4A" />
              </View>
              <Text style={styles.emptyTitle}>No results found</Text>
              <Text style={styles.emptySubtitle}>Try different keywords or check your spelling</Text>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0D',
    paddingTop: 0,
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
    letterSpacing: -0.5,
  },

  // Search Bar
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: SURFACE,
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  searchWrapperFocused: {
    borderColor: 'rgba(200,255,0,0.35)',
    backgroundColor: SURFACE_ELEVATED,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    color: TEXT_PRIMARY,
    paddingVertical: 14,
    fontSize: 15,
    fontWeight: '500',
  },
  clearX: {
    padding: 4,
  },

  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: TEXT_SECONDARY,
    fontSize: 13,
    fontWeight: '500',
    letterSpacing: 0.3,
  },

  // Scroll
  scrollContent: {
    paddingBottom: 180,
  },

  // Offline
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
    color: ACCENT,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.2,
  },

  // Sections
  section: {
    marginBottom: 32,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: TEXT_PRIMARY,
    paddingHorizontal: 20,
    marginBottom: 14,
    letterSpacing: -0.3,
  },
  actionText: {
    color: ACCENT,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  // Recent
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 20,
    gap: 14,
  },
  recentIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: SURFACE,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recentItemText: {
    flex: 1,
    color: TEXT_PRIMARY,
    fontSize: 15,
    fontWeight: '500',
  },

  // Trending Pills
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: 8,
  },
  pill: {
    backgroundColor: SURFACE,
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  pillText: {
    color: TEXT_PRIMARY,
    fontSize: 13,
    fontWeight: '600',
  },

  // Genre Grid
  genreGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: 10,
  },
  genreCard: {
    width: '47.5%',
    aspectRatio: 2,
    borderRadius: 12,
    justifyContent: 'center',
    paddingLeft: 16,
    overflow: 'hidden',
  },
  genreText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
    zIndex: 1,
  },
  genreAccent: {
    position: 'absolute',
    right: -16,
    bottom: -16,
    width: 60,
    height: 60,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.2)',
    transform: [{ rotate: '20deg' }],
  },

  // Horizontal scroll
  hScrollContent: {
    paddingHorizontal: 20,
    gap: 14,
  },

  // Artists
  artistCard: {
    alignItems: 'center',
    width: 90,
  },
  artistImage: {
    width: 90,
    height: 90,
    borderRadius: 45,
    marginBottom: 9,
    backgroundColor: SURFACE,
    borderWidth: 2,
    borderColor: 'rgba(200,255,0,0.2)',
  },
  artistName: {
    color: TEXT_PRIMARY,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    width: 90,
  },
  artistLabel: {
    color: TEXT_SECONDARY,
    fontSize: 11,
    marginTop: 2,
    textAlign: 'center',
    fontWeight: '500',
  },

  // Albums
  albumCard: {
    width: 130,
  },
  albumImage: {
    width: 130,
    height: 130,
    borderRadius: 10,
    marginBottom: 9,
    backgroundColor: SURFACE,
  },
  albumTitle: {
    color: TEXT_PRIMARY,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 16,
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

export default SearchScreen;