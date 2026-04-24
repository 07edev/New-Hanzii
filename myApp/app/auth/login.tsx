import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, KeyboardAvoidingView,
  Platform, ScrollView, Alert as RNAlert,
} from 'react-native';

function Alert(title: string, msg: string) {
  if (Platform.OS === 'web') { window.alert(`${title}\n${msg}`); }
  else { RNAlert.alert(title, msg); }
}
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '@/context/AuthContext';

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert('Lỗi', 'Vui lòng nhập đầy đủ email và mật khẩu');
      return;
    }
    setLoading(true);
    try {
      const res = await login(email.trim(), password);
      if (res.success) {
        router.replace('/(tabs)');
      } else {
        Alert('Đăng nhập thất bại', res.error || 'Email hoặc mật khẩu không đúng');
      }
    } catch {
      Alert('Lỗi', 'Đã xảy ra lỗi không mong muốn');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <LinearGradient colors={['#0d1117', '#1a2332']} style={styles.container}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

          {/* Logo */}
          <View style={styles.logoArea}>
            <Text style={styles.logoEmoji}>🐼</Text>
            <Text style={styles.logoTitle}>HanziiApp</Text>
            <Text style={styles.logoSub}>Học tiếng Trung dễ dàng hơn</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <Text style={styles.formTitle}>Đăng nhập</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                style={styles.input}
                placeholder="example@email.com"
                placeholderTextColor="#555"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Mật khẩu</Text>
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor="#555"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="password"
              />
            </View>

            <TouchableOpacity
              style={[styles.btn, loading && styles.btnDisabled]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.85}
            >
              <LinearGradient colors={['#667eea', '#764ba2']} style={styles.btnGradient}>
                {loading
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.btnText}>Đăng nhập</Text>
                }
              </LinearGradient>
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>hoặc</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Guest */}
            <TouchableOpacity style={styles.guestBtn} onPress={() => router.replace('/(tabs)')}>
              <Text style={styles.guestText}>Tiếp tục không cần đăng nhập</Text>
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Chưa có tài khoản? </Text>
            <TouchableOpacity onPress={() => router.push('/auth/register')}>
              <Text style={styles.footerLink}>Đăng ký ngay</Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },

  logoArea: { alignItems: 'center', marginBottom: 40 },
  logoEmoji: { fontSize: 72, marginBottom: 12 },
  logoTitle: { fontSize: 32, fontWeight: 'bold', color: '#fff', letterSpacing: 1 },
  logoSub: { fontSize: 14, color: '#8e8e93', marginTop: 4 },

  form: {
    backgroundColor: '#1c1c2e',
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
  },
  formTitle: { fontSize: 22, fontWeight: 'bold', color: '#fff', marginBottom: 24 },

  inputGroup: { marginBottom: 16 },
  label: { fontSize: 14, color: '#8e8e93', marginBottom: 8, fontWeight: '500' },
  input: {
    backgroundColor: '#2d2d3f',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#fff',
    borderWidth: 1,
    borderColor: '#3a3a4f',
  },

  btn: { borderRadius: 14, overflow: 'hidden', marginTop: 8 },
  btnDisabled: { opacity: 0.6 },
  btnGradient: { paddingVertical: 16, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },

  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#3a3a4f' },
  dividerText: { color: '#555', marginHorizontal: 12, fontSize: 13 },

  guestBtn: {
    borderWidth: 1, borderColor: '#3a3a4f',
    borderRadius: 14, paddingVertical: 14, alignItems: 'center',
  },
  guestText: { color: '#8e8e93', fontSize: 15 },

  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  footerText: { color: '#8e8e93', fontSize: 15 },
  footerLink: { color: '#667eea', fontSize: 15, fontWeight: '600' },
});
