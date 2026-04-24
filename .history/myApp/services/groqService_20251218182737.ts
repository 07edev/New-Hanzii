// Groq AI Service for generating sentences and dialogues from existing vocabulary
// Get your free API key at: https://console.groq.com/keys

const GROQ_API_KEY = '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';
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

export interface GeneratedContent {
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

export interface GeneratedVocabulary {
  vocabulary: {
    hanzi: string;
    pinyin: string;
    meaning: string;
  }[];
}

class GroqService {
  private apiKey: string = GROQ_API_KEY;

  setApiKey(key: string) {
    this.apiKey = key;
  }

  isConfigured(): boolean {
    return this.apiKey !== 'YOUR_GROQ_API_KEY_HERE' && this.apiKey.length > 0;
  }

  // Tạo mẫu câu và hội thoại từ danh sách từ vựng có sẵn
  async generateContentFromVocabulary(
    topic: string,
    vocabulary: { hanzi: string; pinyin: string; meaning: string }[],
    level: 'beginner' | 'intermediate' | 'advanced'
  ): Promise<GeneratedContent | null> {
    if (!this.isConfigured()) {
      console.error('Groq API key not configured');
      return null;
    }

    const levelText = {
      beginner: 'sơ cấp (câu ngắn, đơn giản)',
      intermediate: 'trung cấp (câu phức tạp hơn)',
      advanced: 'cao cấp (câu phức tạp, thành ngữ)',
    };

    // Tạo danh sách từ vựng để gửi cho AI
    const vocabList = vocabulary.map(v => `${v.hanzi} (${v.pinyin}) - ${v.meaning}`).join('\n');

    const systemPrompt = `Bạn là giáo viên tiếng Trung. Nhiệm vụ: tạo mẫu câu và hội thoại SỬ DỤNG các từ vựng được cung cấp.

QUAN TRỌNG: CHỈ sử dụng các từ trong danh sách từ vựng được cung cấp. Không tạo từ mới.

Trả về JSON thuần (KHÔNG markdown):
{
  "sentencePatterns": [
    {
      "pattern": "Cấu trúc câu với ...",
      "pinyin": "Pinyin của pattern",
      "meaning": "Nghĩa tiếng Việt",
      "examples": [
        {
          "chinese": "Câu ví dụ dùng từ trong danh sách",
          "pinyin": "Pinyin có dấu",
          "vietnamese": "Nghĩa tiếng Việt"
        }
      ]
    }
  ],
  "tips": [
    {
      "title": "Tiêu đề mẹo",
      "content": "Mẹo học liên quan đến các từ trong bài"
    }
  ],
  "dialogues": [
    {
      "title": "Tiêu đề hội thoại",
      "lines": [
        { "speaker": "A", "chinese": "Câu thoại", "pinyin": "Pinyin", "vietnamese": "Nghĩa" },
        { "speaker": "B", "chinese": "Câu thoại", "pinyin": "Pinyin", "vietnamese": "Nghĩa" }
      ]
    }
  ]
}

Yêu cầu:
- 2-3 mẫu câu với ví dụ
- 1-2 mẹo học tập
- 1 đoạn hội thoại 4-6 câu
- Pinyin có dấu thanh điệu
- Độ khó: ${levelText[level]}`;

    const userPrompt = `Chủ đề: "${topic}"

Danh sách từ vựng có sẵn:
${vocabList}

Hãy tạo mẫu câu và hội thoại CHỈ sử dụng các từ trên.`;

    try {
      const response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.7,
          max_tokens: 3000,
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

      const result: GeneratedContent = JSON.parse(jsonStr);
      return result;

    } catch (error) {
      console.error('Error calling Groq API:', error);
      return null;
    }
  }

  // Tạo từ vựng mới khi database không có
  async generateVocabulary(
    topic: string,
    level: 'beginner' | 'intermediate' | 'advanced',
    count: number = 10
  ): Promise<GeneratedVocabulary | null> {
    if (!this.isConfigured()) {
      console.error('Groq API key not configured');
      return null;
    }

    const levelText = {
      beginner: 'sơ cấp (HSK 1-2, từ đơn giản, thông dụng)',
      intermediate: 'trung cấp (HSK 3-4, từ phổ biến)',
      advanced: 'cao cấp (HSK 5-6, từ nâng cao, thành ngữ)',
    };

    const systemPrompt = `Bạn là giáo viên tiếng Trung chuyên nghiệp. Nhiệm vụ: tạo danh sách từ vựng tiếng Trung theo chủ đề.

Trả về JSON thuần (KHÔNG markdown):
{
  "vocabulary": [
    {
      "hanzi": "Chữ Hán",
      "pinyin": "Pinyin có dấu thanh điệu",
      "meaning": "Nghĩa tiếng Việt"
    }
  ]
}

Yêu cầu:
- Tạo ${count} từ vựng
- Chữ Hán phải chính xác
- Pinyin có đầy đủ dấu thanh điệu (ā á ǎ à, ē é ě è, v.v.)
- Nghĩa tiếng Việt rõ ràng
- Độ khó: ${levelText[level]}
- Từ vựng phải liên quan trực tiếp đến chủ đề`;

    const userPrompt = `Tạo ${count} từ vựng tiếng Trung về chủ đề: "${topic}"`;

    try {
      const response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.7,
          max_tokens: 2000,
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

      const result: GeneratedVocabulary = JSON.parse(jsonStr);
      return result;

    } catch (error) {
      console.error('Error calling Groq API for vocabulary:', error);
      return null;
    }
  }
}

export const groqService = new GroqService();
