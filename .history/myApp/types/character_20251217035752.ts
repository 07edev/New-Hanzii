/**
 * Character Type Definition
 * Định nghĩa cấu trúc dữ liệu cho mỗi chữ Hán
 */

export interface Character {
  id: string;
  character: string;  // Chữ Hán (汉字)
  pinyin: string;     // Phiên âm
  vietnamese: string; // Nghĩa tiếng Việt
  example?: string;   // Ví dụ (tùy chọn)
  category?: string;  // Chủ đề (tùy chọn)
}

export interface QuizCategory {
  id: string;
  name: string;
  icon: string;
  color: string[];
}
