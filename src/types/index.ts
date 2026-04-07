// SoundStream Mobile - Type Definitions

export interface Song {
  id: string;
  title: string;
  artist: string;
  artistId: string;
  album: string;
  albumId: string;
  duration: number;
  thumbnail: string;
  videoId: string;
  channelId: string;
  downloaded?: boolean;
  downloadedAt?: number;
  localPath?: string;
  localUri?: string;       // Full file:// path saved at download time
}

export interface Album {
  id: string;
  title: string;
  artist: string;
  artistId: string;
  thumbnail: string;
}

export interface Artist {
  id: string;
  name: string;
  thumbnail: string;
  subscriberCount?: string;
  description?: string;
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  songs: Song[];
  createdAt: number;
  updatedAt: number;
  imageUrl?: string;
}

export interface User {
  id: string;
  email: string;
  username: string;
  avatarUrl?: string;
}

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
