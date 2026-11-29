

import { useState } from 'react';
import {
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';

import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';


import { useAuth } from '../contexts/AuthContext';

export default function RegisterScreen({ onLogin }) {
  const { signUp } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password || !confirmPassword) {
      Alert.alert('Грешка', 'Попълни всички полета.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      Alert.alert('Грешка', 'Въведи валиден имейл.');
      return;
    }

   
if (password.length < 8) {
  Alert.alert(
    'Невалидна парола',
    'Паролата трябва да съдържа поне 8 символа.'
  );
  return;
}

if (!/[a-z]/.test(password)) {
  Alert.alert(
    'Невалидна парола',
    'Паролата трябва да съдържа поне една малка латинска буква.'
  );
  return;
}

if (!/[A-Z]/.test(password)) {
  Alert.alert(
    'Невалидна парола',
    'Паролата трябва да съдържа поне една главна латинска буква.'
  );
  return;
}

if (!/[0-9]/.test(password)) {
  Alert.alert(
    'Невалидна парола',
    'Паролата трябва да съдържа поне една цифра.'
  );
  return;
}

if (password !== password.trim()) {
  Alert.alert(
    'Невалидна парола',
    'Паролата не трябва да започва или завършва с интервал.'
  );
  return;
}


    if (password !== confirmPassword) {
      Alert.alert(
        'Грешка',
        'Двете пароли не съвпадат.'
      );
      return;
    }

    try {
      setLoading(true);

      const data = await signUp(cleanEmail, password);

      if (!data.session) {
        Alert.alert(
          'Регистрацията е изпратена',
          'Провери имейла си за потвърждение, след което влез в приложението.',
          [{ text: 'OK', onPress: onLogin }]
        );
      } else {
        Alert.alert(
          'Успешна регистрация',
          'Профилът ти е създаден.'
        );
      }
    } catch (error) {
      Alert.alert(
        'Грешка при регистрация',
        error.message || 'Възникна проблем.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    
  <KeyboardAwareScrollView
    style={styles.container}
    contentContainerStyle={styles.content}
    keyboardShouldPersistTaps="handled"
    keyboardDismissMode="on-drag"
    bottomOffset={170}
  >


        <Text style={styles.title}>LinguaRoom BG</Text>

        <Text style={styles.subtitle}>
          Създай профил и практикувай чужди езици!
        </Text>

        <Text style={styles.heading}>Регистрация</Text>

        <TextInput
          style={styles.input}
          placeholder="Имейл"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          value={email}
          onChangeText={setEmail}
        />

        <TextInput
          style={styles.input}
          placeholder="Парола (мин. 8 символа, A-z, 0-9)"
          secureTextEntry
          autoComplete="new-password"
          value={password}
          onChangeText={setPassword}
        />

        <Text style={styles.passwordHint}>
  Минимум 8 символа, главна и малка латинска буква и цифра.
</Text>

        <TextInput
          style={styles.input}
          placeholder="Потвърди паролата"
          secureTextEntry
          autoComplete="new-password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />

        <TouchableOpacity
          style={[
            styles.button,
            loading && styles.disabledButton,
          ]}
          onPress={handleRegister}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>
              Регистрация
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onLogin}
          disabled={loading}
          style={styles.loginButton}
        >
          <Text style={styles.loginText}>
            Вече имаш профил? Влез
          </Text>
        </TouchableOpacity>
   
    </KeyboardAwareScrollView>
  );

}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fb',
  },
 content: {
  flexGrow: 1,
  justifyContent: 'flex-start',
  paddingHorizontal: 24,
  paddingTop: 20,
  paddingBottom: 50,
},
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2563eb',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 15,
  },
  heading: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 20,
  },
input: {
  backgroundColor: '#fff',
  borderWidth: 1,
  borderColor: '#cbd5e1',
  borderRadius: 10,
  paddingVertical: 7,
  paddingHorizontal: 14,
  fontSize: 16,
  marginBottom: 8,
},

button: {
  backgroundColor: '#2563eb',
  paddingVertical: 10,
  paddingHorizontal: 16,
  borderRadius: 10,
  alignItems: 'center',
  marginTop: 5,
},

  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: 'bold',
  },
  loginButton: {
    marginTop: 25,
    alignItems: 'center',
    padding: 8,
  },
  loginText: {
    color: '#2563eb',
    fontSize: 15,
  },

  passwordHint: {
  fontSize: 12,
  color: '#64748b',
  marginBottom: 10,
  lineHeight: 18,
},
});
