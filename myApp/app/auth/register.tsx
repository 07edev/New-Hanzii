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

export default function RegisterScreen() {
  const { register } = useAuth();
  const [email, setEmail]           = useState('');
  const [username, setUsername]     = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword]     = useState('');
  const [confirm, setConfirm]       = useState('');
  const [loading, setLoading]       = useState(false);

  const handleRegister = async () => {
    if (!email.trim() || !username.trim() || !password.trim()) {
      Alert('Lỗi', 'Vui lòng nhập email, tên đăng nhập và mật khẩu');
      return;
    }
    if (password !== confirm) {
      Alert('Lỗi', 'Mật khẩu xác nhận không khớp');
      return;
    }
    if (password.length < 6) {
      Alert('Lỗi', 'Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }
    setLoading(true);
    try {
      const res = await register(email.trim(), username.trim(), password, displayName.trim() || undefined);
      if (res.success) {
        router.replace('/(tabs)');
      } else {
        Alert('Đăng ký thất bại', res.error || 'Không thể tạo tài khoản');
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
            <Text style={styles.logoSub}>Tạo tài khoản miễn phí</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <Text style={styles.formTitle}>Đăng ký</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email <Text style={styles.required}>*</Text></Text>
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
              <Text style={styles.label}>Tên đăng nhập <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={styles.input}
                placeholder="username"
                placeholderTextColor="#555"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoComplete="username-new"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Tên hiển thị <Text style={styles.optional}>(tuỳ chọn)</Text></Text>
              <TextInput
                style={styles.input}
                placeholder="Tên của bạn"
                placeholderTextColor="#555"
                value={displayName}
                onChangeText={setDisplayName}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Mật khẩu <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={styles.input}
                placeholder="Tối thiểu 6 ký tự"
                placeholderTextColor="#555"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="password-new"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Xác nhận mật khẩu <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={[styles.input, confirm && password !== confirm && styles.inputError]}
                placeholder="Nhập lại mật khẩu"
                placeholderTextColor="#555"
                value={confirm}
                onChangeText={setConfirm}
                secureTextEntry
                autoComplete="password-new"
              />
              {confirm !== '' && password !== confirm && (
                <Text style={styles.errorText}>Mật khẩu không khớp</Text>
              )}
            </View>

            <TouchableOpacity
              style={[styles.btn, loading && styles.btnDisabled]}
              onPress={handleRegister}
              disabled={loading}
              activeOpacity={0.85}
            >
              <LinearGradient colors={['#667eea', '#764ba2']} style={styles.btnGradient}>
                {loading
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.btnText}>Tạo tài khoản</Text>
                }
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Đã có tài khoản? </Text>
            <TouchableOpacity onPress={() => router.back()}>
              <Text style={styles.footerLink}>Đăng nhập</Text>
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

  logoArea: { alignItems: 'center', marginBottom: 32 },
  logoEmoji: { fontSize: 60, marginBottom: 10 },
  logoTitle: { fontSize: 28, fontWeight: 'bold', color: '#fff', letterSpacing: 1 },
  logoSub: { fontSize: 14, color: '#8e8e93', marginTop: 4 },

  form: {
    backgroundColor: '#1c1c2e',
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
  },
  formTitle: { fontSize: 22, fontWeight: 'bold', color: '#fff', marginBottom: 20 },

  inputGroup: { marginBottom: 14 },
  label: { fontSize: 14, color: '#8e8e93', marginBottom: 7, fontWeight: '500' },
  required: { color: '#ff6b6b' },
  optional: { color: '#555', fontWeight: '400' },
  input: {
    backgroundColor: '#2d2d3f',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 16,
    color: '#fff',
    borderWidth: 1,
    borderColor: '#3a3a4f',
  },
  inputError: { borderColor: '#ff6b6b' },
  errorText: { color: '#ff6b6b', fontSize: 12, marginTop: 4 },

  btn: { borderRadius: 14, overflow: 'hidden', marginTop: 8 },
  btnDisabled: { opacity: 0.6 },
  btnGradient: { paddingVertical: 16, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },

  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  footerText: { color: '#8e8e93', fontSize: 15 },
  footerLink: { color: '#667eea', fontSize: 15, fontWeight: '600' },
});
