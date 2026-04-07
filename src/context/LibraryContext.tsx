import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Song, Playlist } from '../types';
import { useAuth } from './AuthContext';
import { supabase } from '../lib/youtube';

interface LibraryContextType {
  likedSongs: Song[];
  playlists: Playlist[];
  recentlyPlayed: Song[];
  addToLikedSongs: (song: Song) => Promise<void>;
  removeFromLikedSongs: (songId: string) => Promise<void>;
  isLiked: (songId: string) => boolean;
  createPlaylist: (name: string, description?: string) => Promise<Playlist>;
  deletePlaylist: (playlistId: string) => Promise<void>;
  addToPlaylist: (playlistId: string, song: Song) => Promise<void>;
  removeFromPlaylist: (playlistId: string, songId: string) => Promise<void>;
  addToRecentlyPlayed: (song: Song) => void;
  downloadSong: (song: Song) => Promise<void>;
  removeFromDownloads: (songId: string) => Promise<void>;
  getDownloads: () => Promise<Song[]>;
}

const LibraryContext = createContext<LibraryContextType | undefined>(undefined);

export const useLibrary = () => {
  const context = useContext(LibraryContext);
  if (!context) {
    throw new Error('useLibrary must be used within a LibraryProvider');
  }
  return context;
};

export const LibraryProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [likedSongs, setLikedSongs] = useState<Song[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [recentlyPlayed, setRecentlyPlayed] = useState<Song[]>([]);
  const { user } = useAuth();
  
  // Ref to prevent circular syncs
  const isCloudSyncing = React.useRef(false);

  useEffect(() => {
    loadData();
  }, [user]);

  const syncCloudToLocal = async () => {
    if (!user) return;
    try {
      console.log('Syncing Cloud -> Local for user:', user.id);
      
      const [playlistsResponse, likedResponse] = await Promise.all([
        supabase.from('user_playlists').select('*').eq('user_id', user.id),
        supabase.from('user_liked_songs').select('*').eq('user_id', user.id),
      ]);

      if (playlistsResponse.data && playlistsResponse.data.length > 0) {
        const cloudPlaylists: Playlist[] = playlistsResponse.data.map((row: any) => ({
          id: row.id,
          name: row.name,
          description: row.description,
          imageUrl: row.image_url,
          songs: row.songs,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          isPublic: false
        }));
        setPlaylists(cloudPlaylists);
        AsyncStorage.setItem('soundstream_playlists', JSON.stringify(cloudPlaylists));
      }

      if (likedResponse.data && likedResponse.data.length > 0) {
        const cloudLiked: Song[] = likedResponse.data.map((row: any) => row.song_metadata);
        setLikedSongs(cloudLiked);
        AsyncStorage.setItem('soundstream_liked', JSON.stringify(cloudLiked));
      }
    } catch (e) {
      console.error('Cloud Sync failed:', e);
    }
  };

  const loadData = async () => {
    try {
      const [storedLiked, storedPlaylists, storedRecently] = await Promise.all([
        AsyncStorage.getItem('soundstream_liked'),
        AsyncStorage.getItem('soundstream_playlists'),
        AsyncStorage.getItem('soundstream_recently'),
      ]);
      if (storedLiked) setLikedSongs(JSON.parse(storedLiked));
      if (storedPlaylists) setPlaylists(JSON.parse(storedPlaylists));
      if (storedRecently) setRecentlyPlayed(JSON.parse(storedRecently));
      
      if (user) {
        await syncCloudToLocal();
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  useEffect(() => {
    AsyncStorage.setItem('soundstream_liked', JSON.stringify(likedSongs));
  }, [likedSongs]);

  useEffect(() => {
    AsyncStorage.setItem('soundstream_playlists', JSON.stringify(playlists));
  }, [playlists]);

  useEffect(() => {
    AsyncStorage.setItem('soundstream_recently', JSON.stringify(recentlyPlayed));
  }, [recentlyPlayed]);

  const addToLikedSongs = useCallback(async (song: Song) => {
    const updatedSong = { ...song, likedAt: Date.now() };
    setLikedSongs(prev => {
      if (prev.find(s => s.id === song.id)) return prev;
      return [...prev, updatedSong];
    });

    if (user) {
      await supabase.from('user_liked_songs').upsert({
        user_id: user.id,
        song_id: song.id,
        song_metadata: updatedSong,
        liked_at: Date.now()
      });
    }
  }, [user]);

  const removeFromLikedSongs = useCallback(async (songId: string) => {
    setLikedSongs(prev => prev.filter(s => s.id !== songId));
    if (user) {
      await supabase.from('user_liked_songs')
        .delete()
        .match({ user_id: user.id, song_id: songId });
    }
  }, [user]);

  const isLiked = useCallback((songId: string) => {
    return likedSongs.some(s => s.id === songId);
  }, [likedSongs]);

  const createPlaylist = useCallback(async (name: string, description?: string): Promise<Playlist> => {
    const newPlaylist: Playlist = {
      id: `playlist_${Date.now()}`,
      name,
      description,
      songs: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      imageUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300',
    };
    setPlaylists(prev => [...prev, newPlaylist]);

    if (user) {
      await supabase.from('user_playlists').insert({
        id: newPlaylist.id,
        user_id: user.id,
        name: newPlaylist.name,
        description: newPlaylist.description,
        image_url: newPlaylist.imageUrl,
        songs: newPlaylist.songs,
        created_at: newPlaylist.createdAt,
        updated_at: newPlaylist.updatedAt
      });
    }

    return newPlaylist;
  }, [user]);

  const deletePlaylist = useCallback(async (playlistId: string) => {
    setPlaylists(prev => prev.filter(p => p.id !== playlistId));
    if (user) {
      await supabase.from('user_playlists')
        .delete()
        .match({ user_id: user.id, id: playlistId });
    }
  }, [user]);

  const addToPlaylist = useCallback(async (playlistId: string, song: Song) => {
    let targetPlaylist: Playlist | undefined;
    
    setPlaylists(prev => prev.map(p => {
      if (p.id === playlistId) {
        if (p.songs.find(s => s.id === song.id)) return p;
        targetPlaylist = { ...p, songs: [...p.songs, song], updatedAt: Date.now() };
        return targetPlaylist;
      }
      return p;
    }));

    setTimeout(async () => {
      if (user && targetPlaylist) {
        await supabase.from('user_playlists')
          .update({ songs: targetPlaylist.songs, updated_at: targetPlaylist.updatedAt })
          .match({ user_id: user.id, id: playlistId });
      }
    }, 100);
  }, [user]);

  const removeFromPlaylist = useCallback(async (playlistId: string, songId: string) => {
    let targetPlaylist: Playlist | undefined;

    setPlaylists(prev => prev.map(p => {
      if (p.id === playlistId) {
        targetPlaylist = { ...p, songs: p.songs.filter(s => s.id !== songId), updatedAt: Date.now() };
        return targetPlaylist;
      }
      return p;
    }));

    setTimeout(async () => {
      if (user && targetPlaylist) {
        await supabase.from('user_playlists')
          .update({ songs: targetPlaylist.songs, updated_at: targetPlaylist.updatedAt })
          .match({ user_id: user.id, id: playlistId });
      }
    }, 100);
  }, [user]);

  const addToRecentlyPlayed = useCallback((song: Song) => {
    setRecentlyPlayed(prev => {
      const filtered = prev.filter(s => s.id !== song.id);
      return [song, ...filtered].slice(0, 50);
    });
  }, []);

  // Download song (marks as downloaded in local storage)
  const downloadSong = useCallback(async (song: Song) => {
    const downloads = JSON.parse(await AsyncStorage.getItem('soundstream_downloads') || '[]');
    if (!downloads.find((d: Song) => d.id === song.id)) {
      const newDownload = { ...song, downloaded: true, downloadedAt: Date.now() };
      downloads.push(newDownload);
      await AsyncStorage.setItem('soundstream_downloads', JSON.stringify(downloads));
    }
  }, []);

  const removeFromDownloads = useCallback(async (songId: string) => {
    const downloads = JSON.parse(await AsyncStorage.getItem('soundstream_downloads') || '[]');
    const filtered = downloads.filter((d: Song) => d.id !== songId);
    await AsyncStorage.setItem('soundstream_downloads', JSON.stringify(filtered));
  }, []);

  const getDownloads = useCallback(async (): Promise<Song[]> => {
    const downloads = JSON.parse(await AsyncStorage.getItem('soundstream_downloads') || '[]');
    return downloads;
  }, []);

  return (
    <LibraryContext.Provider value={{
      likedSongs,
      playlists,
      recentlyPlayed,
      addToLikedSongs,
      removeFromLikedSongs,
      isLiked,
      createPlaylist,
      deletePlaylist,
      addToPlaylist,
      removeFromPlaylist,
      addToRecentlyPlayed,
      downloadSong,
      removeFromDownloads,
      getDownloads,
    }}>
      {children}
    </LibraryContext.Provider>
  );
};
