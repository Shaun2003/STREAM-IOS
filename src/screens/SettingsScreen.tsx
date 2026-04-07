import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Image, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../context/AuthContext';

const ACCENT = '#C8FF00';
const SURFACE = 'rgba(255,255,255,0.06)';
const SURFACE_ELEVATED = 'rgba(255,255,255,0.09)';
const TEXT_PRIMARY = '#EEEEF2';
const TEXT_SECONDARY = '#6B6B80';

const SettingsScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { user, signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
  };

  const settingsItems = [
    { icon: 'person-outline', label: 'Account', onPress: () => { } },
    { icon: 'notifications-outline', label: 'Notifications', onPress: () => { } },
    { icon: 'lock-closed-outline', label: 'Privacy', onPress: () => { } },
    { icon: 'help-circle-outline', label: 'Help', onPress: () => { } },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#0F0F14', '#0A0A0D']} style={StyleSheet.absoluteFill} />

      <ScrollView contentContainerStyle={{ paddingBottom: 180 }}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={28} color={ACCENT} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Settings</Text>
        </View>

        {/* Profile */}
        <View style={styles.profile}>
          <Image
            source={{ uri: user?.avatarUrl || 'https://api.dicebear.com/7.x/avataaars/svg?seed=user' }}
            style={styles.avatar}
          />
          <Text style={styles.username}>{user?.username || 'User'}</Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>

        {/* Settings List */}
        <View style={styles.section}>
          {settingsItems.map((item, index) => (
            <TouchableOpacity key={index} style={styles.settingItem} onPress={item.onPress}>
              <Ionicons name={item.icon as any} size={24} color={ACCENT} style={styles.settingIcon} />
              <Text style={styles.settingLabel}>{item.label}</Text>
              <Ionicons name="chevron-forward" size={24} color={TEXT_SECONDARY} />
            </TouchableOpacity>
          ))}
        </View>

        {/* Sign Out */}
        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        {/* App Info */}
        <View style={styles.appInfo}>
          <Text style={styles.appName}>Sean Stream</Text>
          <Text style={styles.appVersion}>Version 1.0.0</Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0D' },

  // Header
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: 64, paddingHorizontal: 20, marginBottom: 20 },
  backButton: { marginRight: 16 },
  headerTitle: { fontSize: 24, fontWeight: '800', color: TEXT_PRIMARY },

  // Profile
  profile: { alignItems: 'center', marginBottom: 32 },
  avatar: { width: 100, height: 100, borderRadius: 50, marginBottom: 12, borderWidth: 2, borderColor: ACCENT },
  username: { fontSize: 22, fontWeight: '800', color: TEXT_PRIMARY },
  email: { fontSize: 14, color: TEXT_SECONDARY, marginTop: 4 },

  // Settings Section
  section: { paddingHorizontal: 20, marginBottom: 32 },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: SURFACE,
    padding: 16,
    borderRadius: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: SURFACE_ELEVATED,
  },
  settingIcon: { marginRight: 16 },
  settingLabel: { flex: 1, fontSize: 16, fontWeight: '600', color: TEXT_PRIMARY },

  // Sign Out
  signOutButton: {
    backgroundColor: '#FF453A20',
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#FF453A',
  },
  signOutText: { color: '#FF453A', fontSize: 16, fontWeight: '700' },

  // App Info
  appInfo: { alignItems: 'center', paddingBottom: 40 },
  appName: { color: TEXT_SECONDARY, fontSize: 14, fontWeight: '600' },
  appVersion: { color: TEXT_SECONDARY, fontSize: 12, marginTop: 4 },
});

export default SettingsScreen;