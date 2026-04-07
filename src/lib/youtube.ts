import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://rduspveoneaqwstpnswl.supabase.co';
const supabaseAnonKey = 'sb_publishable_YuRLwFkeqvTJc1AWxRcIJg_BDGTKjb4';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

import { Song, Playlist } from '../types';
export { Song, Playlist };

export const YOUTUBE_API_KEY = 'AIzaSyCpbcqf4WZxq7UVJUZ-XVO7qTFpBeJE0kI';

// ─── Backend URL ────────────────────────────────────────────────────────────
// For local development this points to your LAN server.
// Before deploying set EXPO_PUBLIC_BACKEND_URL to your cloud backend URL, e.g.:
//   EXPO_PUBLIC_BACKEND_URL=https://soundstream-backend.onrender.com
// Expo's EXPO_PUBLIC_ prefix exposes env vars to the JS bundle at build time.
export const BACKEND_URL: string =
  (process.env.EXPO_PUBLIC_BACKEND_URL as string) || 'http://10.0.0.207:5000';


// Use backend reverse proxy to bypass CORS on Web PWAs
export const YOUTUBE_BASE_URL = `${BACKEND_URL}/api/youtube`;
export const YOUTUBE_SEARCH_URL = `${BACKEND_URL}/api/youtube/search`;


// Get audio stream URL from backend
export const getAudioStreamUrl = async (videoId: string): Promise<string> => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/audio/${videoId}`);
    
    if (!response.ok) {
      throw new Error('Failed to get audio URL');
    }
    
    const data = await response.json();
    if (data.audioUrl) {
      console.log('Got audio URL for:', videoId);
      return data.audioUrl;
    }
    
    // Fallback
    return `https://www.youtube.com/watch?v=${videoId}`;
  } catch (error) {
    console.error('Error getting audio stream from backend:', error);
    // Fallback to direct YouTube URL
    return `https://www.youtube.com/watch?v=${videoId}`;
  }
};

export const parseDuration = (duration: string): number => {
  const match = duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1]) || 0;
  const minutes = parseInt(match[2]) || 0;
  const seconds = parseInt(match[3]) || 0;
  return hours * 3600 + minutes * 60 + seconds;
};

export const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

// Get video details including duration
export const getVideoDetails = async (videoId: string) => {
  try {
    const response = await fetch(
      `${YOUTUBE_BASE_URL}/videos?part=contentDetails,snippet&id=${videoId}&key=${YOUTUBE_API_KEY}`
    );
    const data = await response.json();
    if (data.items && data.items.length > 0) {
      const item = data.items[0];
      return {
        duration: parseDuration(item.contentDetails.duration),
        title: item.snippet.title,
        channelTitle: item.snippet.channelTitle,
        channelId: item.snippet.channelId,
        thumbnail: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url,
        publishedAt: item.snippet.publishedAt,
      };
    }
    return null;
  } catch (error) {
    console.error('Get video details error:', error);
    return null;
  }
};

// Get video durations for multiple videos
export const getVideoDurations = async (videoIds: string[]): Promise<Record<string, number>> => {
  try {
    if (videoIds.length === 0) return {};

    const response = await fetch(
      `${YOUTUBE_BASE_URL}/videos?part=contentDetails,status&id=${videoIds.join(',')}&key=${YOUTUBE_API_KEY}`
    );
    const data = await response.json();

    const durations: Record<string, number> = {};
    if (data.items) {
      data.items.forEach((item: any) => {
        durations[item.id] = parseDuration(item.contentDetails.duration);
      });
    }
    return durations;
  } catch (error) {
    console.error('Get video durations error:', error);
    return {};
  }
};

// Check if videos are embeddable
export const checkEmbeddable = async (videoIds: string[]): Promise<Record<string, boolean>> => {
  try {
    if (videoIds.length === 0) return {};

    const response = await fetch(
      `${YOUTUBE_BASE_URL}/videos?part=status&id=${videoIds.join(',')}&key=${YOUTUBE_API_KEY}`
    );
    const data = await response.json();

    const embeddable: Record<string, boolean> = {};
    if (data.items) {
      data.items.forEach((item: any) => {
        // Video is embeddable if publicStatsViewable is true (generally safer indicator)
        embeddable[item.id] = item.status?.publicStatsViewable !== false;
      });
    }
    return embeddable;
  } catch (error) {
    console.error('Check embeddable error:', error);
    return {};
  }
};

export const searchSongs = async (query: string, maxResults: number = 20) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/search?q=${encodeURIComponent(query)}`);
    const data = await response.json();
    
    const uniqueTitles = new Set();
    const songs: Song[] = [];
    
    for (const item of (data.videos || [])) {
      const duration = item.duration?.seconds || 0;
      const titleClean = item.title.toLowerCase().replace(/official|video|audio|lyric|mv/g, '').trim();
      
      if (duration < 7200 && !uniqueTitles.has(titleClean)) {
        uniqueTitles.add(titleClean);
        songs.push({
          id: item.videoId,
          title: item.title,
          artist: item.author?.name || 'Unknown',
          artistId: item.author?.url || '',
          album: 'Unknown Album',
          albumId: '',
          duration,
          thumbnail: item.thumbnail || '',
          videoId: item.videoId,
          channelId: item.author?.url || '',
        });
      }
      if (songs.length >= maxResults) break;
    }
    
    return songs;
  } catch (error) {
    console.error('Search error:', error);
    throw error;
  }
};

export const searchAll = async (query: string, maxResults: number = 15) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/search?q=${encodeURIComponent(query)}`);
    const data = await response.json();

    const uniqueTitles = new Set();
    const songs: Song[] = [];
    
    for (const item of (data.videos || [])) {
      const duration = item.duration?.seconds || 0;
      const titleClean = item.title.toLowerCase().replace(/official|video|audio|lyric|mv/g, '').trim();
      
      if (duration <= 7200 && !uniqueTitles.has(titleClean)) {
        uniqueTitles.add(titleClean);
        songs.push({
          id: item.videoId,
          title: item.title,
          artist: item.author?.name || 'Unknown',
          artistId: item.author?.url || '',
          album: 'Unknown Album',
          albumId: '',
          duration,
          thumbnail: item.thumbnail || '',
          videoId: item.videoId,
          channelId: item.author?.url || '',
        });
      }
      if (songs.length >= maxResults) break;
    }

    const artists = (data.accounts || []).slice(0, maxResults).map((item: any) => ({
      id: item.url,
      name: item.name,
      thumbnail: item.image || '',
      description: item.subCountLabel || '',
    }));

    const albums = (data.playlists || []).slice(0, maxResults).map((item: any) => ({
      id: item.listId,
      title: item.title,
      artist: item.author?.name || 'Unknown',
      artistId: item.author?.url || '',
      thumbnail: item.image || '',
    }));

    return { songs, artists, albums };
  } catch (error) {
    console.error('Search error:', error);
    throw error;
  }
};

export const getChannelDetails = async (channelId: string) => {
  return {
    id: channelId,
    name: "Artist / Channel",
    thumbnail: "https://api.dicebear.com/7.x/avataaars/svg?seed=" + channelId,
    subscriberCount: "1M+",
    description: "Welcome to the artist's page."
  };
};

export const getChannelUploads = async (channelId: string, maxResults: number = 20) => {
  // Graceful fallback for Channel pages without Google API
  return searchSongs(`artist music`, maxResults);
};

export const getPlaylistItems = async (playlistId: string, maxResults: number = 50) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/playlist/${playlistId}`);
    const data = await response.json();

    if (!data.videos) return [];

    return data.videos.slice(0, maxResults).map((item: any) => ({
      id: item.videoId,
      title: item.title,
      artist: item.author?.name || 'Unknown',
      artistId: item.author?.url || '',
      album: data.title || 'Unknown Playlist',
      albumId: playlistId,
      duration: item.duration?.seconds || 0,
      thumbnail: item.thumbnail || '',
      videoId: item.videoId,
      channelId: item.author?.url || '',
    }));
  } catch (error) {
    console.error('Playlist items error:', error);
    throw error;
  }
};

export const getPopularMusic = async (maxResults: number = 30) => {
  return searchSongs('popular top hits music video', maxResults);
};

export const getTrendingMusic = async (maxResults: number = 30) => {
  return searchSongs('trending new music video', maxResults);
};

export const searchAlbums = async (query: string, maxResults: number = 10) => {
  const all = await searchAll(query, maxResults);
  return all.albums;
};

export const getMusicCategories = () => {
  return [
    { id: 'pop', name: 'Pop', query: 'pop music' },
    { id: 'rock', name: 'Rock', query: 'rock music' },
    { id: 'hiphop', name: 'Hip Hop', query: 'hip hop music' },
    { id: 'electronic', name: 'Electronic', query: 'electronic music' },
    { id: 'jazz', name: 'Jazz', query: 'jazz music' },
    { id: 'classical', name: 'Classical', query: 'classical music' },
  ];
};
