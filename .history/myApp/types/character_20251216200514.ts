/**
 * Character Type Definition
 * Định nghĩa cấu trúc dữ liệu cho mỗi chữ Hán
 */

export interface Character {
  id: string;
  character: string;  // Chữ Hán (汉字)
  pinyin: string;     // Phiên âm
  meaning: string;    // Nghĩa tiếng Việt
  example?: string;   // Câu ví dụ (tùy chọn)
}
