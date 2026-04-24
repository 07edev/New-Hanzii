// Groq AI Service for generating Chinese lessons
// Get your free API key at: https://console.groq.com/keys

const GROQ_API_KEY = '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';
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

export interface GeneratedLesson {
  vocabulary: {
    hanzi: string;
    pinyin: string;
    sinoVietnamese: string;
    meaning: string;
  }[];
  sentencePatterns: {
    pattern: string;
    pinyin: string;
    meaning: string;
    examples: {
      chinese: string;
      pinyin: string;
      vietnamese: string;
    }[];
  }[];
  tips: {
    title: string;
    content: string;
  }[];
  dialogues: {
    title: string;
    lines: {
      speaker: string;
      chinese: string;
      pinyin: string;
      vietnamese: string;
    }[];
  }[];
}

const SYSTEM_PROMPT = `Bạn là một giáo viên tiếng Trung chuyên nghiệp. Khi được yêu cầu tạo bài học về một chủ đề, hãy trả về JSON với format sau (KHÔNG có markdown, chỉ JSON thuần):

{
  "vocabulary": [
    {
      "hanzi": "汉字",
      "pinyin": "hànzì",
      "sinoVietnamese": "HÁN TỰ",
      "meaning": "Chữ Hán"
    }
  ],
  "sentencePatterns": [
    {
      "pattern": "我想...",
      "pinyin": "Wǒ xiǎng...",
      "meaning": "Tôi muốn...",
      "examples": [
        {
          "chinese": "我想学中文",
          "pinyin": "Wǒ xiǎng xué zhōngwén",
          "vietnamese": "Tôi muốn học tiếng Trung"
        }
      ]
    }
  ],
  "tips": [
    {
      "title": "Mẹo ghi nhớ",
      "content": "Nội dung mẹo học..."
    }
  ],
  "dialogues": [
    {
      "title": "Hội thoại mẫu",
      "lines": [
        {
          "speaker": "A",
          "chinese": "你好！",
          "pinyin": "Nǐ hǎo!",
          "vietnamese": "Xin chào!"
        }
      ]
    }
  ]
}

Yêu cầu:
- Từ vựng: 8-12 từ phổ biến liên quan đến chủ đề
- Mẫu câu: 2-3 cấu trúc câu hay dùng với ví dụ
- Mẹo: 1-2 mẹo học tập hữu ích
- Hội thoại: 1 đoạn hội thoại ngắn 4-6 câu
- Âm Hán Việt (sinoVietnamese) phải viết HOA
- Pinyin có dấu thanh điệu
- Độ khó phù hợp với trình độ được chỉ định`;

class GroqService {
  private apiKey: string = GROQ_API_KEY;

  setApiKey(key: string) {
    this.apiKey = key;
  }

  isConfigured(): boolean {
    return this.apiKey !== 'YOUR_GROQ_API_KEY_HERE' && this.apiKey.length > 0;
  }

  async generateLesson(topic: string, level: 'beginner' | 'intermediate' | 'advanced'): Promise<GeneratedLesson | null> {
    if (!this.isConfigured()) {
      console.error('Groq API key not configured');
      return null;
    }

    const levelText = {
      beginner: 'sơ cấp (HSK 1-2, từ vựng đơn giản, câu ngắn)',
      intermediate: 'trung cấp (HSK 3-4, từ vựng phong phú hơn)',
      advanced: 'cao cấp (HSK 5-6, từ vựng chuyên sâu, thành ngữ)',
    };

    const userPrompt = `Tạo bài học tiếng Trung về chủ đề "${topic}" cho trình độ ${levelText[level]}. Trả về JSON thuần, không markdown.`;

    try {
      const response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile', // Model miễn phí, nhanh
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.7,
          max_tokens: 4000,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        console.error('Groq API error:', error);
        return null;
      }

      const data = await response.json();
      const content = data.choices[0]?.message?.content;

      if (!content) {
        console.error('No content in response');
        return null;
      }

      // Parse JSON từ response
      // Loại bỏ markdown code blocks nếu có
      let jsonStr = content.trim();
      if (jsonStr.startsWith('```json')) {
        jsonStr = jsonStr.slice(7);
      }
      if (jsonStr.startsWith('```')) {
        jsonStr = jsonStr.slice(3);
      }
      if (jsonStr.endsWith('```')) {
        jsonStr = jsonStr.slice(0, -3);
      }
      jsonStr = jsonStr.trim();

      const lesson: GeneratedLesson = JSON.parse(jsonStr);
      return lesson;

    } catch (error) {
      console.error('Error calling Groq API:', error);
      return null;
    }
  }
}

export const groqService = new GroqService();
