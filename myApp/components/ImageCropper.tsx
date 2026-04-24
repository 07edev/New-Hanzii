import React, { useState, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Image,
  PanResponder, Dimensions, ActivityIndicator,
} from 'react-native';
import * as ImageManipulator from 'expo-image-manipulator';

const SCREEN = Dimensions.get('window');
const MIN_SIZE = 40;

interface Props {
  imageUri: string;
  imageWidth: number;
  imageHeight: number;
  onCrop: (base64: string) => void;
  onCancel: () => void;
}

export function ImageCropper({ imageUri, imageWidth, imageHeight, onCrop, onCancel }: Props) {
  // Tính scale để ảnh vừa màn hình
  const dispW = SCREEN.width;
  const dispH = SCREEN.height * 0.75;
  const scale = Math.min(dispW / imageWidth, dispH / imageHeight);
  const imgW = imageWidth * scale;
  const imgH = imageHeight * scale;
  const offsetX = (SCREEN.width - imgW) / 2;
  const offsetY = 80; // dưới header

  // Crop box state (tọa độ trong không gian ảnh hiển thị)
  const [box, setBox] = useState({
    x: imgW * 0.1 + offsetX,
    y: imgH * 0.1 + offsetY,
    w: imgW * 0.8,
    h: imgH * 0.8,
  });
  const boxRef = useRef(box);
  boxRef.current = box;

  const [processing, setProcessing] = useState(false);

  // Drag toàn bộ box
  const dragStart = useRef({ x: 0, y: 0 });
  const boxPan = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => {
      dragStart.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
    },
    onPanResponderMove: (e) => {
      const dx = e.nativeEvent.pageX - dragStart.current.x;
      const dy = e.nativeEvent.pageY - dragStart.current.y;
      dragStart.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
      setBox(b => ({
        ...b,
        x: Math.max(offsetX, Math.min(b.x + dx, offsetX + imgW - b.w)),
        y: Math.max(offsetY, Math.min(b.y + dy, offsetY + imgH - b.h)),
      }));
    },
  });

  // Resize từ góc bottom-right
  const resizeStart = useRef({ x: 0, y: 0 });
  const resizePan = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => {
      e.stopPropagation?.();
      resizeStart.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
    },
    onPanResponderMove: (e) => {
      const dx = e.nativeEvent.pageX - resizeStart.current.x;
      const dy = e.nativeEvent.pageY - resizeStart.current.y;
      resizeStart.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
      setBox(b => ({
        ...b,
        w: Math.max(MIN_SIZE, Math.min(b.w + dx, offsetX + imgW - b.x)),
        h: Math.max(MIN_SIZE, Math.min(b.h + dy, offsetY + imgH - b.y)),
      }));
    },
  });

  // Resize từ góc top-left
  const resizeTLStart = useRef({ x: 0, y: 0 });
  const resizeTLPan = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => {
      resizeTLStart.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
    },
    onPanResponderMove: (e) => {
      const dx = e.nativeEvent.pageX - resizeTLStart.current.x;
      const dy = e.nativeEvent.pageY - resizeTLStart.current.y;
      resizeTLStart.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
      setBox(b => {
        const newW = Math.max(MIN_SIZE, b.w - dx);
        const newH = Math.max(MIN_SIZE, b.h - dy);
        return {
          x: b.x + (b.w - newW),
          y: b.y + (b.h - newH),
          w: newW,
          h: newH,
        };
      });
    },
  });

  const handleCrop = useCallback(async () => {
    setProcessing(true);
    try {
      // Convert tọa độ hiển thị → tọa độ ảnh gốc
      const cropX = Math.round((box.x - offsetX) / scale);
      const cropY = Math.round((box.y - offsetY) / scale);
      const cropW = Math.round(box.w / scale);
      const cropH = Math.round(box.h / scale);

      const result = await ImageManipulator.manipulateAsync(
        imageUri,
        [{ crop: { originX: cropX, originY: cropY, width: cropW, height: cropH } }],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG, base64: true }
      );
      onCrop(result.base64!);
    } catch {
      setProcessing(false);
    }
  }, [box, imageUri, scale, offsetX, offsetY, onCrop]);

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={onCancel} style={s.cancelBtn}>
          <Text style={s.cancelText}>Hủy</Text>
        </TouchableOpacity>
        <Text style={s.title}>Chọn vùng dịch</Text>
        <TouchableOpacity
          onPress={handleCrop}
          style={s.confirmBtn}
          disabled={processing}
        >
          {processing
            ? <ActivityIndicator color="#fff" size="small" />
            : <Text style={s.confirmText}>Dịch</Text>
          }
        </TouchableOpacity>
      </View>

      {/* Ảnh nền */}
      <View style={[s.imageContainer, { top: offsetY }]}>
        <Image
          source={{ uri: imageUri }}
          style={{ width: imgW, height: imgH }}
          resizeMode="contain"
        />
      </View>

      {/* Overlay tối bên ngoài box */}
      {/* top */}
      <View pointerEvents="none" style={[s.overlay, { top: offsetY, left: offsetX, width: imgW, height: box.y - offsetY }]} />
      {/* bottom */}
      <View pointerEvents="none" style={[s.overlay, { top: box.y + box.h, left: offsetX, width: imgW, height: offsetY + imgH - box.y - box.h }]} />
      {/* left */}
      <View pointerEvents="none" style={[s.overlay, { top: box.y, left: offsetX, width: box.x - offsetX, height: box.h }]} />
      {/* right */}
      <View pointerEvents="none" style={[s.overlay, { top: box.y, left: box.x + box.w, width: offsetX + imgW - box.x - box.w, height: box.h }]} />

      {/* Crop box — drag để di chuyển */}
      <View
        style={[s.cropBox, { left: box.x, top: box.y, width: box.w, height: box.h }]}
        {...boxPan.panHandlers}
      >
        {/* Viền */}
        <View style={[s.border, s.borderTop]} />
        <View style={[s.border, s.borderBottom]} />
        <View style={[s.border, s.borderLeft]} />
        <View style={[s.border, s.borderRight]} />

        {/* Đường kẻ 1/3 */}
        <View pointerEvents="none" style={[s.gridLine, { top: box.h / 3, left: 0, right: 0, height: 1 }]} />
        <View pointerEvents="none" style={[s.gridLine, { top: box.h * 2 / 3, left: 0, right: 0, height: 1 }]} />
        <View pointerEvents="none" style={[s.gridLine, { left: box.w / 3, top: 0, bottom: 0, width: 1 }]} />
        <View pointerEvents="none" style={[s.gridLine, { left: box.w * 2 / 3, top: 0, bottom: 0, width: 1 }]} />

        {/* Góc top-left — resize */}
        <View style={s.cornerTL} {...resizeTLPan.panHandlers}>
          <View style={s.cornerDot} />
        </View>

        {/* Góc bottom-right — resize */}
        <View style={s.cornerBR} {...resizePan.panHandlers}>
          <View style={s.cornerDot} />
        </View>
      </View>

      {/* Hint */}
      <View style={s.hint}>
        <Text style={s.hintText}>Kéo để di chuyển · Kéo góc để thay đổi kích thước</Text>
      </View>
    </View>
  );
}

const BORDER = 2;
const CORNER = 20;

const s = StyleSheet.create({
  container: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 999 },
  header: {
    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 52, paddingHorizontal: 20, paddingBottom: 12,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  title: { fontSize: 16, fontWeight: '700', color: '#fff' },
  cancelBtn: { padding: 4 },
  cancelText: { fontSize: 16, color: '#8e8e93' },
  confirmBtn: {
    backgroundColor: '#667eea', borderRadius: 10,
    paddingHorizontal: 16, paddingVertical: 8, minWidth: 60, alignItems: 'center',
  },
  confirmText: { fontSize: 15, fontWeight: '700', color: '#fff' },

  imageContainer: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },

  overlay: { position: 'absolute', backgroundColor: 'rgba(0,0,0,0.55)' },

  cropBox: { position: 'absolute' },

  border: { position: 'absolute', backgroundColor: '#fff' },
  borderTop: { top: 0, left: 0, right: 0, height: BORDER },
  borderBottom: { bottom: 0, left: 0, right: 0, height: BORDER },
  borderLeft: { left: 0, top: 0, bottom: 0, width: BORDER },
  borderRight: { right: 0, top: 0, bottom: 0, width: BORDER },

  gridLine: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.25)' },

  cornerTL: {
    position: 'absolute', top: -12, left: -12,
    width: CORNER + 12, height: CORNER + 12,
    justifyContent: 'flex-start', alignItems: 'flex-start', padding: 4,
  },
  cornerBR: {
    position: 'absolute', bottom: -12, right: -12,
    width: CORNER + 12, height: CORNER + 12,
    justifyContent: 'flex-end', alignItems: 'flex-end', padding: 4,
  },
  cornerDot: {
    width: CORNER, height: CORNER, borderRadius: 4,
    backgroundColor: '#fff',
  },

  hint: {
    position: 'absolute', bottom: 40, left: 0, right: 0, alignItems: 'center',
  },
  hintText: { color: 'rgba(255,255,255,0.6)', fontSize: 13 },
});
