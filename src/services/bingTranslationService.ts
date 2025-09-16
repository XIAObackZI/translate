import axios, { type AxiosResponse } from 'axios';

export interface BingTranslationResult {
  detectedLanguage: {
    language: string;
    score: number;
  };
  translations: Array<{
    text: string;
    to: string;
  }>;
}

export interface BingTranslationError {
  error: {
    code: string;
    message: string;
  };
}

class BingTranslationService {
  private readonly baseUrl = 'https://api.mymemory.translated.net';

  /**
   * 翻译文本到指定语言
   */
  async translate(
    text: string, 
    from: string, 
    to: string
  ): Promise<{ translatedText: string; detectedLanguage?: string }> {
    try {
      const response = await this.makeTranslationRequest(text, from, to);
      
      if (response.data && response.data.responseData) {
        const translatedText = response.data.responseData.translatedText || text;
        const detectedLanguage = response.data.responseData.detectedSourceLanguage;
        
        return {
          translatedText,
          detectedLanguage: detectedLanguage ? this.normalizeLanguageCode(detectedLanguage) : undefined
        };
      }
      
      throw new Error('No translation result received');
    } catch (error: any) {
      console.error('Bing translation failed:', error);
      throw new Error(`Bing翻译失败: ${error.message}`);
    }
  }

  /**
   * 检测语言
   */
  async detectLanguage(text: string): Promise<string> {
    try {
      const response = await this.makeTranslationRequest(text, 'auto', 'en');
      
      if (response.data && response.data.responseData) {
        const detectedLanguage = response.data.responseData.detectedSourceLanguage;
        if (detectedLanguage) {
          return this.normalizeLanguageCode(detectedLanguage);
        }
      }
      
      throw new Error('Language detection failed');
    } catch (error: any) {
      console.error('Bing language detection failed:', error);
      throw new Error(`Bing语言检测失败: ${error.message}`);
    }
  }

  /**
   * 执行翻译请求
   */
  private async makeTranslationRequest(
    text: string, 
    from: string, 
    to: string
  ): Promise<AxiosResponse<any>> {
    const url = `${this.baseUrl}/get`;
    const params = new URLSearchParams({
      q: text,
      langpair: `${from || 'auto'}|${to}`
    });

    return await axios.get(url, {
      params,
      timeout: 10000
    });
  }

  /**
   * 标准化语言代码
   */
  private normalizeLanguageCode(code: string): string {
    const languageMap: { [key: string]: string } = {
      'zh': 'zh-cn',
      'zh-Hans': 'zh-cn',
      'zh-Hant': 'zh-tw',
      'en': 'en',
      'es': 'es',
      'fr': 'fr',
      'de': 'de',
      'it': 'it',
      'pt': 'pt',
      'ru': 'ru',
      'ja': 'ja',
      'ko': 'ko',
      'ar': 'ar',
      'hi': 'hi',
      'th': 'th',
      'vi': 'vi',
      'tr': 'tr',
      'nl': 'nl',
      'sv': 'sv',
      'da': 'da',
      'no': 'no',
      'fi': 'fi',
      'hu': 'hu',
      'ro': 'ro',
      'bg': 'bg',
      'hr': 'hr',
      'sk': 'sk',
      'sl': 'sl',
      'et': 'et',
      'lv': 'lv',
      'lt': 'lt',
      'cs': 'cs',
      'pl': 'pl',
      'uk': 'uk'
    };

    return languageMap[code] || code;
  }


  /**
   * 测试连接
   */
  async testConnection(): Promise<{ success: boolean; message: string }> {
    try {
      await this.translate('Hello', 'en', 'zh-cn');
      return {
        success: true,
        message: 'Bing翻译服务连接正常'
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Bing翻译服务连接失败: ${error.message}`
      };
    }
  }

  /**
   * 获取支持的语言列表
   */
  getSupportedLanguages(): Array<{ code: string; name: string }> {
    return [
      { code: 'auto', name: '自动检测' },
      { code: 'zh-cn', name: '简体中文' },
      { code: 'zh-tw', name: '繁体中文' },
      { code: 'en', name: '英语' },
      { code: 'es', name: '西班牙语' },
      { code: 'fr', name: '法语' },
      { code: 'de', name: '德语' },
      { code: 'it', name: '意大利语' },
      { code: 'pt', name: '葡萄牙语' },
      { code: 'ru', name: '俄语' },
      { code: 'ja', name: '日语' },
      { code: 'ko', name: '韩语' },
      { code: 'ar', name: '阿拉伯语' },
      { code: 'hi', name: '印地语' },
      { code: 'th', name: '泰语' },
      { code: 'vi', name: '越南语' },
      { code: 'tr', name: '土耳其语' },
      { code: 'nl', name: '荷兰语' },
      { code: 'sv', name: '瑞典语' },
      { code: 'da', name: '丹麦语' },
      { code: 'no', name: '挪威语' },
      { code: 'fi', name: '芬兰语' },
      { code: 'hu', name: '匈牙利语' },
      { code: 'ro', name: '罗马尼亚语' },
      { code: 'bg', name: '保加利亚语' },
      { code: 'hr', name: '克罗地亚语' },
      { code: 'sk', name: '斯洛伐克语' },
      { code: 'sl', name: '斯洛文尼亚语' },
      { code: 'et', name: '爱沙尼亚语' },
      { code: 'lv', name: '拉脱维亚语' },
      { code: 'lt', name: '立陶宛语' },
      { code: 'cs', name: '捷克语' },
      { code: 'pl', name: '波兰语' },
      { code: 'uk', name: '乌克兰语' }
    ];
  }
}

export const bingTranslationService = new BingTranslationService();
