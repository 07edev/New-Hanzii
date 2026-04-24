import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  TextInput, Alert, Platform, ActivityIndicator, Modal, KeyboardAvoidingView, Image,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/apiClient';

function showAlert(title: string, msg: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n${msg}`);
  else Alert.alert(title, msg);
}

const HSK_LEVELS = ['Chọn trình độ của bạn', 'HSK 1', 'HSK 2', 'HSK 3', 'HSK 4', 'HSK 5', 'HSK 6', 'HSK 7-9'];

export default function AccountScreen() {
  const { user, logout, updateUser } = useAuth();

  const [displayName, setDisplayName] = useState(user?.displayName || user?.username || '');
  const [avatarUri, setAvatarUri] = useState<string | null>(user?.avatarUrl || null);
  const [saving, setSaving] = useState(false);

  const handlePickAvatar = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { showAlert('Quyền truy cập', 'Cần quyền truy cập thư viện ảnh'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
      base64: true,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const base64 = `data:image/jpeg;base64,${asset.base64}`;
    setAvatarUri(asset.uri);
    setSaving(true);
    const res = await api.patch<any>('/api/auth/profile', { avatarUrl: base64 });
    setSaving(false);
    if (res.success) {
      await updateUser({ avatarUrl: base64 });
    } else {
      showAlert('Lỗi', 'Không thể cập nhật ảnh');
    }
  };

  // Fetch dữ liệu mới nhất từ backend mỗi lần mở trang
  useFocusEffect(useCallback(() => {
    api.get<any>('/api/auth/me').then(res => {
      if (res.success && res.data) {
        updateUser(res.data);
        setDisplayName(res.data.displayName || res.data.username || '');
      }
    });
  }, []));

  const [hskModal, setHskModal] = useState(false);
  const [selectedHsk, setSelectedHsk] = useState('Chọn trình độ của bạn');

  const [pwModal, setPwModal] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  const handleSave = async () => {
    if (!displayName.trim()) { showAlert('Lỗi', 'Tên không được trống'); return; }
    setSaving(true);
    const res = await api.patch<any>('/api/auth/profile', { displayName: displayName.trim() });
    setSaving(false);
    if (res.success) {
      await updateUser({ displayName: displayName.trim() });
      showAlert('✅', 'Đã lưu thay đổi');
    } else {
      showAlert('Lỗi', res.error || 'Không thể lưu');
    }
  };

  const handleChangePassword = async () => {
    if (!currentPw || !newPw || !confirmPw) { showAlert('Lỗi', 'Vui lòng điền đầy đủ'); return; }
    if (newPw !== confirmPw) { showAlert('Lỗi', 'Mật khẩu mới không khớp'); return; }
    if (newPw.length < 6) { showAlert('Lỗi', 'Mật khẩu mới tối thiểu 6 ký tự'); return; }
    setPwLoading(true);
    const res = await api.patch<any>('/api/auth/change-password', { currentPassword: currentPw, newPassword: newPw });
    setPwLoading(false);
    if (res.success) {
      setPwModal(false);
      setCurrentPw(''); setNewPw(''); setConfirmPw('');
      showAlert('✅', 'Đổi mật khẩu thành công');
    } else {
      showAlert('Lỗi', res.error || 'Không thể đổi mật khẩu');
    }
  };

  const handleLogout = () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Đăng xuất khỏi tài khoản?')) { logout(); router.replace('/(tabs)' as any); }
    } else {
      Alert.alert('Đăng xuất', 'Đăng xuất khỏi tài khoản?', [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Đăng xuất', style: 'destructive', onPress: () => { logout(); router.replace('/(tabs)' as any); } },
      ]);
    }
  };

  const createdAt = user ? new Date().toLocaleDateString('vi-VN') : '';

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backIcon}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Tài khoản</Text>
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
            {saving ? <ActivityIndicator color="#667eea" size="small" /> : <Text style={styles.saveBtnText}>Lưu</Text>}
          </TouchableOpacity>
        </View>

        {/* Avatar */}
        <View style={styles.avatarSection}>
          <TouchableOpacity onPress={handlePickAvatar} activeOpacity={0.8}>
            <View style={styles.avatarWrap}>
              {avatarUri
                ? <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
                : <Text style={styles.avatarEmoji}>🐼</Text>
              }
              <View style={styles.avatarCameraBtn}>
                <Text style={styles.avatarCameraIcon}>📷</Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* Main card */}
        <View style={styles.card}>
          {/* Tên tài khoản */}
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Tên tài khoản</Text>
          </View>
          <View style={styles.inputWrap}>
            <TextInput
              style={styles.input}
              value={displayName}
              onChangeText={setDisplayName}
              placeholderTextColor="#555"
            />
            <Text style={styles.editIcon}>✏️</Text>
          </View>

          <View style={styles.divider} />

          {/* Cấp độ */}
          <TouchableOpacity style={styles.selectRow} onPress={() => setHskModal(true)}>
            <Text style={styles.rowLabel}>Cấp độ</Text>
            <View style={styles.selectRight}>
              <Text style={styles.selectValue}>{selectedHsk}</Text>
              <Text style={styles.chevron}>›</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          {/* Mật khẩu */}
          <TouchableOpacity style={styles.selectRow} onPress={() => setPwModal(true)}>
            <Text style={styles.rowLabel}>Mật khẩu</Text>
            <View style={styles.selectRight}>
              <Text style={styles.selectValue}>Đổi mật khẩu</Text>
              <Text style={styles.chevron}>›</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Info card */}
        <View style={styles.card}>
          {/* Email */}
          <View style={styles.infoRow}>
            <Text style={styles.rowLabel}>Email</Text>
          </View>
          <View style={styles.infoValueWrap}>
            <Text style={styles.infoValue}>{user?.email}</Text>
          </View>

          <View style={styles.divider} />

          {/* Phiên bản */}
          <View style={styles.infoRow}>
            <Text style={styles.rowLabel}>Phiên bản</Text>
          </View>
          <View style={styles.versionRow}>
            <View style={styles.vipBadge}>
              <Text style={styles.vipText}>VIP</Text>
              <Text style={styles.versionLabel}>Miễn phí</Text>
            </View>
            <View style={styles.aiBadge}>
              <Text style={styles.aiText}>AI</Text>
              <Text style={styles.versionLabel}>Miễn phí</Text>
            </View>
          </View>

          <View style={styles.divider} />

          {/* ID + Huy hiệu */}
          <View style={styles.twoColRow}>
            <View style={styles.col}>
              <Text style={styles.rowLabel}>ID</Text>
              <Text style={styles.colValue}>{user?.id?.slice(-7).toUpperCase() || '---'}</Text>
            </View>
            <View style={styles.colDivider} />
            <View style={styles.col}>
              <Text style={styles.rowLabel}>Huy hiệu</Text>
              <View style={styles.badgeRow}>
                <Text style={styles.badgeStar}>⭐</Text>
                <Text style={styles.colValue}>Thành viên mới</Text>
              </View>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Ngôn ngữ */}
          <View style={styles.twoColRow}>
            <View style={styles.col}>
              <Text style={styles.rowLabel}>Đăng nhập với</Text>
              <Text style={styles.colValue}>Email</Text>
            </View>
            <View style={styles.colDivider} />
            <View style={styles.col}>
              <Text style={styles.rowLabel}>Ngôn ngữ</Text>
              <Text style={styles.colValue}>🇻🇳 Tiếng Việt</Text>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Tạo lúc */}
          <View style={styles.infoRow}>
            <Text style={styles.rowLabel}>Tạo lúc</Text>
          </View>
          <Text style={styles.infoValue}>{createdAt}</Text>
        </View>

        {/* Đăng xuất */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Đăng xuất</Text>
        </TouchableOpacity>

      </ScrollView>

      {/* Modal HSK */}
      <Modal visible={hskModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Chọn trình độ</Text>
            {HSK_LEVELS.slice(1).map(lv => (
              <TouchableOpacity
                key={lv}
                style={[styles.hskItem, selectedHsk === lv && styles.hskItemActive]}
                onPress={() => { setSelectedHsk(lv); setHskModal(false); }}
              >
                <Text style={[styles.hskItemText, selectedHsk === lv && styles.hskItemTextActive]}>{lv}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.modalCancel} onPress={() => setHskModal(false)}>
              <Text style={styles.modalCancelText}>Hủy</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal đổi mật khẩu */}
      <Modal visible={pwModal} transparent animationType="slide">
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Đổi mật khẩu</Text>
            <TextInput
              style={styles.pwInput}
              placeholder="Mật khẩu hiện tại"
              placeholderTextColor="#555"
              secureTextEntry
              value={currentPw}
              onChangeText={setCurrentPw}
            />
            <TextInput
              style={styles.pwInput}
              placeholder="Mật khẩu mới"
              placeholderTextColor="#555"
              secureTextEntry
              value={newPw}
              onChangeText={setNewPw}
            />
            <TextInput
              style={styles.pwInput}
              placeholder="Xác nhận mật khẩu mới"
              placeholderTextColor="#555"
              secureTextEntry
              value={confirmPw}
              onChangeText={setConfirmPw}
            />
            <TouchableOpacity style={styles.pwConfirmBtn} onPress={handleChangePassword} disabled={pwLoading}>
              {pwLoading
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.pwConfirmText}>Xác nhận</Text>
              }
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalCancel} onPress={() => setPwModal(false)}>
              <Text style={styles.modalCancelText}>Hủy</Text>
            </TouchableOpacity>
          </View>
        </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d1117' },
  scroll: { paddingBottom: 60 },

  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingTop: 56, paddingHorizontal: 20, paddingBottom: 12,
  },
  backBtn: { width: 60, padding: 4 },
  backIcon: { fontSize: 36, color: '#fff', lineHeight: 40 },
  title: { flex: 1, fontSize: 18, fontWeight: '700', color: '#fff', textAlign: 'center' },
  saveBtn: { width: 60, paddingVertical: 8, backgroundColor: '#2d2d3f', borderRadius: 20, alignItems: 'center' },
  saveBtnText: { color: '#667eea', fontSize: 15, fontWeight: '600' },

  avatarSection: { alignItems: 'center', paddingVertical: 16 },
  avatarWrap: {
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: '#1c1c2e', alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: '#3a3a4f',
  },
  avatarImage: { width: 90, height: 90, borderRadius: 45 },
  avatarEmoji: { fontSize: 52 },
  avatarCameraBtn: {
    position: 'absolute', bottom: 0, right: 0,
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: '#667eea', alignItems: 'center', justifyContent: 'center',
  },
  avatarCameraIcon: { fontSize: 13 },

  card: {
    backgroundColor: '#1c1c2e', borderRadius: 16,
    marginHorizontal: 16, marginBottom: 12, padding: 16,
  },
  divider: { height: 1, backgroundColor: '#2d2d3f', marginVertical: 12 },

  row: { marginBottom: 8 },
  rowLabel: { fontSize: 13, color: '#8e8e93', fontWeight: '500' },

  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#2d2d3f', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 2,
  },
  input: { flex: 1, fontSize: 16, color: '#fff', paddingVertical: 10 },
  editIcon: { fontSize: 16, marginLeft: 8 },

  selectRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  selectRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  selectValue: { fontSize: 15, color: '#fff' },
  chevron: { fontSize: 20, color: '#8e8e93', lineHeight: 22 },

  infoRow: { marginBottom: 6 },
  infoValueWrap: { backgroundColor: '#2d2d3f', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12 },
  infoValue: { fontSize: 15, color: '#8e8e93' },

  versionRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
  vipBadge: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#2d2d3f', borderRadius: 10, padding: 12,
  },
  aiBadge: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#2d2d3f', borderRadius: 10, padding: 12,
  },
  vipText: { color: '#667eea', fontWeight: '700', fontSize: 13 },
  aiText: { color: '#667eea', fontWeight: '700', fontSize: 13 },
  versionLabel: { color: '#8e8e93', fontSize: 14 },

  twoColRow: { flexDirection: 'row' },
  col: { flex: 1 },
  colDivider: { width: 1, backgroundColor: '#2d2d3f', marginHorizontal: 16 },
  colValue: { fontSize: 14, color: '#fff', marginTop: 6 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  badgeStar: { fontSize: 14 },

  logoutBtn: {
    marginHorizontal: 16, marginTop: 8,
    backgroundColor: '#1c1c2e', borderRadius: 14,
    paddingVertical: 16, alignItems: 'center',
    borderWidth: 1, borderColor: '#3a3a4f',
  },
  logoutText: { color: '#ff4444', fontSize: 16, fontWeight: '600' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalBox: { backgroundColor: '#1c1c2e', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#fff', marginBottom: 20 },

  hskItem: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#2d2d3f' },
  hskItemActive: { },
  hskItemText: { fontSize: 16, color: '#fff' },
  hskItemTextActive: { color: '#667eea', fontWeight: '700' },

  pwInput: {
    backgroundColor: '#2d2d3f', borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: '#fff', marginBottom: 12,
  },
  pwConfirmBtn: {
    backgroundColor: '#667eea', borderRadius: 12,
    paddingVertical: 14, alignItems: 'center', marginBottom: 12,
  },
  pwConfirmText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  modalCancel: { paddingVertical: 12, alignItems: 'center' },
  modalCancelText: { color: '#8e8e93', fontSize: 15 },
});
