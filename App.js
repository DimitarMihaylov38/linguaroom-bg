
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { StatusBar } from 'expo-status-bar';

import {
  AuthProvider,
  useAuth,
} from './src/contexts/AuthContext';

import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import CreateRoomScreen from './src/screens/CreateRoomScreen';
import RoomDetailsScreen from './src/screens/RoomDetailsScreen';
import EditRoomScreen from './src/screens/EditRoomScreen';
import ChatScreen from './src/screens/ChatScreen';
import CameraScreen from './src/screens/CameraScreen';
import MainTabs from './src/navigation/MainTabs';

const Stack = createNativeStackNavigator();

function RootNavigator() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.subtitle}>Зареждане...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      {session ? (
        <Stack.Navigator>
          <Stack.Screen
            name="Main"
            component={MainTabs}
            options={{ headerShown: false }}
          />

          <Stack.Screen
            name="CreateRoom"
            component={CreateRoomScreen}
            options={{
              title: 'Създай стая',
              headerBackTitle: 'Назад',
            }}
          />
          <Stack.Screen
  name="RoomDetails"
  component={RoomDetailsScreen}
  options={{ title: 'Езикова стая', headerBackTitle: 'Назад' }}
/>
<Stack.Screen
  name="EditRoom"
  component={EditRoomScreen}
  options={{ title: 'Редактиране на стая' }}
/>

<Stack.Screen
  name="Chat"
  component={ChatScreen}
  options={{ title: 'Групов чат' }}
/>

<Stack.Screen
  name="Camera"
  component={CameraScreen}
  options={{ title: 'Профилна снимка' }}
/>


        </Stack.Navigator>
      ) : (
        <Stack.Navigator>
          <Stack.Screen
            name="Login"
            options={{ headerShown: false }}
          >
            {({ navigation }) => (
              <LoginScreen
                onRegister={() =>
                  navigation.navigate('Register')
                }
              />
            )}
          </Stack.Screen>

          <Stack.Screen
            name="Register"
            options={{ title: 'Регистрация' }}
          >
            {({ navigation }) => (
              <RegisterScreen
                onLogin={() =>
                  navigation.navigate('Login')
                }
              />
            )}
          </Stack.Screen>
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
}


export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar
        style="dark"
        backgroundColor="#f5f7fb"
      />

      <KeyboardProvider>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f7fb',
  },
  subtitle: {
    marginTop: 15,
    fontSize: 16,
    color: '#475569',
  },
});

