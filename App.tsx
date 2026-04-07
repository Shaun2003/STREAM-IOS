import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { LibraryProvider } from './src/context/LibraryContext';
import { PlayerProvider, usePlayer } from './src/context/PlayerContext';

import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import HomeScreen from './src/screens/HomeScreen';
import SearchScreen from './src/screens/SearchScreen';
import LibraryScreen from './src/screens/LibraryScreen';
import DownloadsScreen from './src/screens/DownloadsScreen';
import LikedSongsScreen from './src/screens/LikedSongsScreen';
import ArtistScreen from './src/screens/ArtistScreen';
import AlbumScreen from './src/screens/AlbumScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import PlaylistScreen from './src/screens/PlaylistScreen';
import FullPlayer from './src/screens/FullPlayer';
import PlayerBar from './src/components/PlayerBar';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// Playback is now handled by expo-av inside PlayerContext.
// This wrapper is a simple passthrough kept for future extensibility.
const PlayerWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <>{children}</>;
};

const MainTabs = () => {
  const { showFullPlayer, setShowFullPlayer } = usePlayer();

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <FullPlayer
        visible={showFullPlayer}
        onClose={() => setShowFullPlayer(false)}
      />
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            elevation: 0,
            borderTopWidth: 0,
            height: 65,
            paddingBottom: 15,
            paddingTop: 5,
          },
          tabBarBackground: () => (
            <BlurView tint="dark" intensity={80} style={StyleSheet.absoluteFill} />
          ),
          tabBarActiveTintColor: '#C8FF00',
          tabBarInactiveTintColor: '#B3B3B3',
          tabBarLabelStyle: {
            fontSize: 10,
            fontWeight: '600',
            marginTop: -5,
          }
        }}
      >
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={{
            tabBarLabel: '', tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? "home" : "home-outline"} size={30} color={color} />
          }}
        />
        <Tab.Screen
          name="Search"
          component={SearchScreen}
          options={{
            tabBarLabel: '', tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? "search" : "search-outline"} size={30} color={color} />
          }}
        />
        <Tab.Screen
          name="Library"
          component={LibraryScreen}
          options={{
            tabBarLabel: '',
            tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? "library" : "library-outline"} size={30} color={color} />
          }}
        />
        <Tab.Screen
          name="Downloads"
          component={DownloadsScreen}
          options={{
            tabBarLabel: '',
            tabBarIcon: ({ color }) => <Ionicons name="download" size={30} color={color} />
          }}
        />
      </Tab.Navigator>
      <PlayerBar />
    </View>
  );
};

const AuthStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Register" component={RegisterScreen} />
  </Stack.Navigator>
);

const MainStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Main" component={MainTabs} />
    <Stack.Screen name="Liked" component={LikedSongsScreen} />
    <Stack.Screen name="Artist" component={ArtistScreen} />
    <Stack.Screen name="Album" component={AlbumScreen} />
    <Stack.Screen name="Playlist" component={PlaylistScreen} />
    <Stack.Screen name="Settings" component={SettingsScreen} />
  </Stack.Navigator>
);

const AppNavigator = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      {user ? <MainStack /> : <AuthStack />}
    </NavigationContainer>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <LibraryProvider>
        <PlayerProvider>
          <PlayerWrapper>
            <StatusBar style="light" />
            <AppNavigator />
          </PlayerWrapper>
        </PlayerProvider>
      </LibraryProvider>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#FFF',
    fontSize: 18,
  },
});
