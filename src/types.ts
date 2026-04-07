// User type for authentication
export interface User {
  id: string;
  email: string;
  username: string;
  avatarUrl?: string;
}

// Song type for music tracks
export interface Song {
  id: string;
  title: string;
  artist: string;
  artistId?: string;
  album: string;
  albumId?: string;
  duration: number;
  thumbnail: string;
  videoId: string;
  channelId?: string;
  localPath?: string;
  downloaded?: boolean;
  downloadedAt?: number;
  likedAt?: number;
}

// Playlist type
export interface Playlist {
  id: string;
  name: string;
  description?: string;
  songs: Song[];
  createdAt: number;
  updatedAt: number;
  imageUrl: string;
}

// Artist type
export interface Artist {
  id: string;
  name: string;
  thumbnail: string;
  description?: string;
  subscriberCount?: string;
}

// Album type (represented as playlists)
export interface Album {
  id: string;
  title: string;
  artist: string;
  artistId?: string;
  thumbnail: string;
}

// Player state type
export interface PlayerState {
  currentSong: Song | null;
  isPlaying: boolean;
  queue: Song[];
  currentIndex: number;
  progress: number;
  duration: number;
  shuffle: boolean;
  repeat: 'off' | 'all' | 'one';
  volume: number;
  sleepTimerEnd: number | null;
  isInfiniteRadioOn: boolean;
}
