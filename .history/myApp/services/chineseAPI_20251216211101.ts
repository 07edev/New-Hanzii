import { Character } from '@/types/character';

/**
 * Service để lấy dữ liệu chữ Hán từ CC-CEDICT API
 * Sử dụng MDBG Chinese Dictionary API (dựa trên CC-CEDICT)
 */

const API_URL = 'https://www.mdbg.net/chinese/dictionary';

export const chineseAPI = {
  /**
   * Tìm kiếm chữ Hán theo từ khóa
   */
  async searchCharacter(query: string): Promise<Character[]> {
    try {
      if (!query.trim()) {
        return [];
      }

      // MDBG API endpoint
      const params = new URLSearchParams({
        page: 'worddict',
        wdrst: '0',
        wdqb: query.trim()
      });

      const response = await fetch(`${API_URL}?${params}`, {
        method: 'GET',
        headers: {
          'Accept': 'text/html',
        },
      });

      if (!response.ok) {
        throw new Error(`API returned ${response.status}`);
      }

      const html = await response.text();
      
      // Parse HTML response
      const characters = this.parseSearchResults(html);
      
      return characters;
    } catch (error) {
      console.error('Error fetching from CC-CEDICT API:', error);
      throw error;
    }
  },

  /**
   * Parse HTML response từ MDBG
   */
  parseSearchResults(html: string): Character[] {
    const results: Character[] = [];
    
    try {
      // Tìm các entry trong HTML
      // Format: <div class="defs">...</div>
      const regex = /<div class="head">(.*?)<\/div>[\s\S]*?<div class="pinyin">(.*?)<\/div>[\s\S]*?<div class="defs">(.*?)<\/div>/gi;
      
      let match;
      let count = 0;
      
      while ((match = regex.exec(html)) !== null && count < 20) {
        const character = this.cleanHTML(match[1]);
        const pinyin = this.cleanHTML(match[2]);
        const meaning = this.cleanHTML(match[3]);
        
        if (character && pinyin && meaning) {
          results.push({
            id: `api-${character}-${count}`,
            character: character.trim(),
            pinyin: pinyin.trim(),
            meaning: meaning.trim(),
            example: undefined,
          });
          count++;
        }
      }
    } catch (error) {
      console.error('Error parsing HTML:', error);
    }
    
    return results;
  },

  /**
   * Làm sạch HTML tags
   */
  cleanHTML(html: string): string {
    return html
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\s+/g, ' ')
      .trim();
  },

  /**
   * Lấy thông tin chi tiết của 1 chữ Hán
   */
  async getCharacterDetail(character: string): Promise<Character | null> {
    try {
      const results = await this.searchCharacter(character);
      return results.length > 0 ? results[0] : null;
    } catch (error) {
      console.error('Error fetching character detail:', error);
      return null;
    }
  },
};
