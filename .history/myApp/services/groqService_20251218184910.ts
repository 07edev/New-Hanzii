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

    // Chi tiết yêu cầu theo từng cấp độ
    const levelConfig = {
      beginner: {
        name: 'SƠ CẤP (HSK 1-2)',
        sentenceRules: '- Câu ngắn 3-5 từ\n- Chỉ dùng cấu trúc: 是, 有, 很 + adj, 在 + place\n- Không dùng bổ ngữ, không ghép câu',
        dialogueRules: '- Hội thoại 4 câu đơn giản\n- Chủ đề: chào hỏi, giới thiệu cơ bản\n- Mỗi câu tối đa 6 từ',
        exampleCount: '1-2 ví dụ mỗi mẫu câu',
      },
      intermediate: {
        name: 'TRUNG CẤP (HSK 3-4)',
        sentenceRules: '- Câu 6-10 từ\n- Dùng cấu trúc: 因为...所以, 虽然...但是, 如果...就, 越来越\n- Có thể dùng bổ ngữ kết quả, bổ ngữ xu hướng',
        dialogueRules: '- Hội thoại 6-8 câu\n- Chủ đề: mua sắm, hỏi đường, đặt món\n- Có câu hỏi và trả lời phức tạp hơn',
        exampleCount: '2-3 ví dụ mỗi mẫu câu',
      },
      advanced: {
        name: 'CAO CẤP (HSK 5-6)',
        sentenceRules: '- Câu dài 10+ từ, phức tạp\n- Dùng thành ngữ (成语), cấu trúc nâng cao: 不但...而且, 即使...也, 无论...都\n- Có câu bị động, câu chữ 把, bổ ngữ phức tạp',
        dialogueRules: '- Hội thoại 8-10 câu\n- Chủ đề: thảo luận, tranh luận, ý kiến\n- Dùng thành ngữ và từ ngữ trang trọng',
        exampleCount: '2-3 ví dụ nâng cao mỗi mẫu câu',
      },
    };

    const config = levelConfig[level];

    // Tạo danh sách từ vựng để gửi cho AI
    const vocabList = vocabulary.map(v => `${v.hanzi} (${v.pinyin}) - ${v.meaning}`).join('\n');

    const systemPrompt = `Bạn là giáo viên tiếng Trung chuyên nghiệp. Nhiệm vụ: tạo mẫu câu và hội thoại theo CẤP ĐỘ ${config.name}.

QUAN TRỌNG: 
- CHỈ sử dụng các từ trong danh sách từ vựng được cung cấp
- PHẢI tuân thủ đúng cấp độ ${config.name}

YÊU CẦU CẤP ĐỘ ${config.name}:

📝 MẪU CÂU:
${config.sentenceRules}

💬 HỘI THOẠI:
${config.dialogueRules}

Trả về JSON thuần (KHÔNG markdown):
{
  "sentencePatterns": [
    {
      "pattern": "Cấu trúc câu tiếng Trung",
      "pinyin": "Pinyin có dấu thanh điệu",
      "meaning": "Nghĩa tiếng Việt + giải thích ngữ pháp",
      "examples": [
        {
          "chinese": "Câu ví dụ đúng cấp độ ${config.name}",
          "pinyin": "Pinyin có dấu",
          "vietnamese": "Nghĩa tiếng Việt"
        }
      ]
    }
  ],
  "tips": [
    {
      "title": "Mẹo học cấp độ ${config.name}",
      "content": "Lời khuyên cụ thể cho người học cấp độ này"
    }
  ],
  "dialogues": [
    {
      "title": "Tiêu đề hội thoại",
      "lines": [
        { "speaker": "A", "chinese": "Câu thoại", "pinyin": "Pinyin", "vietnamese": "Nghĩa" }
      ]
    }
  ]
}

Yêu cầu:
- 2-3 mẫu câu, ${config.exampleCount}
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

    const levelConfig = {
      beginner: {
        name: 'SƠ CẤP (HSK 1-2)',
        rules: '- Từ 1-2 chữ đơn giản\\n- Từ thông dụng hàng ngày\\n- Nét viết đơn giản (dưới 10 nét)\\n- Ví dụ: 人, 大, 小, 好, 吃',
      },
      intermediate: {
        name: 'TRUNG CẤP (HSK 3-4)', 
        rules: '- Từ 2-3 chữ\\n- Từ ghép phổ biến\\n- Có thể có từ trừu tượng\\n- Ví dụ: 认识, 环境, 经验, 影响',
      },
      advanced: {
        name: 'CAO CẤP (HSK 5-6)',
        rules: '- Từ 2-4 chữ, bao gồm thành ngữ\\n- Từ chuyên ngành, từ trang trọng\\n- Thành ngữ 4 chữ (成语)\\n- Ví dụ: 一举两得, 心血来潮, 循序渐进',
      },
    };

    const config = levelConfig[level];

    const systemPrompt = `Bạn là giáo viên tiếng Trung chuyên nghiệp. Nhiệm vụ: tạo danh sách từ vựng tiếng Trung theo chủ đề VÀ CẤP ĐỘ.

CẤP ĐỘ: ${config.name}
YÊU CẦU TỪ VỰNG:
${config.rules}

Trả về JSON thuần (KHÔNG markdown):
{
  "vocabulary": [
    {
      "hanzi": "Chữ Hán đúng cấp độ ${config.name}",
      "pinyin": "Pinyin có dấu thanh điệu",
      "meaning": "Nghĩa tiếng Việt"
    }
  ]
}

QUAN TRỌNG:
- Tạo ${count} từ vựng ĐÚNG cấp độ ${config.name}
- Chữ Hán phải chính xác
- Pinyin có đầy đủ dấu thanh điệu (ā á ǎ à, ē é ě è, v.v.)
- Nghĩa tiếng Việt rõ ràng
- Từ vựng phải liên quan trực tiếp đến chủ đề`;

    const userPrompt = `Tạo ${count} từ vựng tiếng Trung cấp độ ${config.name} về chủ đề: "${topic}"`;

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
