import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  Image, StyleSheet, TextInput, Modal, StatusBar
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLibrary } from '../context/LibraryContext';

const ACCENT = '#C8FF00';
const SURFACE = 'rgba(255,255,255,0.06)';
const SURFACE_ELEVATED = 'rgba(255,255,255,0.09)';
const TEXT_PRIMARY = '#EEEEF2';
const TEXT_SECONDARY = '#6B6B80';

const LibraryScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { playlists, likedSongs, createPlaylist } = useLibrary();

  const [showModal, setShowModal] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');

  const handleCreatePlaylist = async () => {
    if (newPlaylistName.trim()) {
      await createPlaylist(newPlaylistName);
      setNewPlaylistName('');
      setShowModal(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#0F0F14', '#0A0A0D']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>SEAN STREAM</Text>
          <Text style={styles.title}>Your Library</Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.headerBtn}>
            <Ionicons name="search" size={18} color={TEXT_PRIMARY} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerBtn} onPress={() => setShowModal(true)}>
            <Ionicons name="add" size={22} color={ACCENT} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Quick Access */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Access</Text>

          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => navigation.navigate('Liked')}
            activeOpacity={0.8}
          >
            <View style={[styles.quickIcon, { backgroundColor: 'rgba(200,255,0,0.15)' }]}>
              <Ionicons name="heart" size={20} color={ACCENT} />
            </View>
            <View style={styles.quickInfo}>
              <Text style={styles.quickTitle}>Liked Songs</Text>
              <Text style={styles.quickSubtitle}>{likedSongs.length} songs</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => navigation.navigate('Downloads')}
            activeOpacity={0.8}
          >
            <View style={styles.quickIcon}>
              <Ionicons name="download-outline" size={20} color={TEXT_PRIMARY} />
            </View>
            <View style={styles.quickInfo}>
              <Text style={styles.quickTitle}>Downloads</Text>
              <Text style={styles.quickSubtitle}>Offline music</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Playlists */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Playlists</Text>

          {playlists.length === 0 ? (
            <TouchableOpacity style={styles.emptyState} onPress={() => setShowModal(true)}>
              <View style={styles.emptyIcon}>
                <Ionicons name="musical-notes-outline" size={28} color="#3A3A4A" />
              </View>
              <Text style={styles.emptyTitle}>No playlists yet</Text>
              <Text style={styles.emptySubtitle}>Create one to get started</Text>
            </TouchableOpacity>
          ) : (
            playlists.map((playlist) => (
              <TouchableOpacity
                key={playlist.id}
                style={styles.playlistCard}
                onPress={() => navigation.navigate('Playlist', { id: playlist.id })}
                activeOpacity={0.8}
              >
                <Image
                  source={{ uri: playlist.imageUrl || 'https://via.placeholder.com/100' }}
                  style={styles.playlistImage}
                />

                <View style={styles.playlistInfo}>
                  <Text style={styles.playlistTitle}>{playlist.name}</Text>
                  <Text style={styles.playlistSubtitle}>
                    {playlist.songs.length} songs
                  </Text>
                </View>

                <Ionicons name="chevron-forward" size={18} color={TEXT_SECONDARY} />
              </TouchableOpacity>
            ))
          )}
        </View>

      </ScrollView>

      {/* Modal */}
      <Modal visible={showModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>New Playlist</Text>

            <TextInput
              style={styles.modalInput}
              placeholder="Playlist name"
              placeholderTextColor={TEXT_SECONDARY}
              value={newPlaylistName}
              onChangeText={setNewPlaylistName}
              autoFocus
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setShowModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalCreate}
                onPress={handleCreatePlaylist}
              >
                <Text style={styles.modalCreateText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0D' },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 64,
    paddingBottom: 20,
  },

  eyebrow: {
    fontSize: 10,
    letterSpacing: 3,
    color: ACCENT,
    fontWeight: '700',
  },

  title: {
    fontSize: 28,
    fontWeight: '800',
    color: TEXT_PRIMARY,
  },

  headerActions: {
    flexDirection: 'row',
    gap: 10,
  },

  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: SURFACE,
    justifyContent: 'center',
    alignItems: 'center',
  },

  scrollContent: {
    paddingBottom: 180,
  },

  section: {
    marginBottom: 28,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: TEXT_PRIMARY,
    paddingHorizontal: 20,
    marginBottom: 14,
  },

  quickCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: SURFACE,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },

  quickIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: SURFACE_ELEVATED,
    justifyContent: 'center',
    alignItems: 'center',
  },

  quickInfo: {
    marginLeft: 12,
  },

  quickTitle: {
    color: TEXT_PRIMARY,
    fontWeight: '700',
  },

  quickSubtitle: {
    color: TEXT_SECONDARY,
    fontSize: 12,
  },

  playlistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 10,
    borderRadius: 14,
    backgroundColor: SURFACE,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },

  playlistImage: {
    width: 56,
    height: 56,
    borderRadius: 10,
    marginRight: 12,
  },

  playlistInfo: {
    flex: 1,
  },

  playlistTitle: {
    color: TEXT_PRIMARY,
    fontWeight: '700',
    fontSize: 14,
  },

  playlistSubtitle: {
    color: TEXT_SECONDARY,
    fontSize: 12,
    marginTop: 2,
  },

  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },

  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: SURFACE,
    justifyContent: 'center',
    alignItems: 'center',
  },

  emptyTitle: {
    color: TEXT_PRIMARY,
    fontSize: 16,
    marginTop: 14,
    fontWeight: '700',
  },

  emptySubtitle: {
    color: TEXT_SECONDARY,
    marginTop: 6,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    padding: 20,
  },

  modalContent: {
    backgroundColor: '#111118',
    borderRadius: 20,
    padding: 20,
  },

  modalTitle: {
    color: TEXT_PRIMARY,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 16,
  },

  modalInput: {
    backgroundColor: SURFACE,
    borderRadius: 12,
    padding: 14,
    color: TEXT_PRIMARY,
    marginBottom: 16,
  },

  modalButtons: {
    flexDirection: 'row',
    gap: 10,
  },

  modalCancel: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: SURFACE,
    alignItems: 'center',
  },

  modalCancelText: {
    color: TEXT_PRIMARY,
  },

  modalCreate: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: ACCENT,
    alignItems: 'center',
  },

  modalCreateText: {
    color: '#000',
    fontWeight: '700',
  },
});

export default LibraryScreen;