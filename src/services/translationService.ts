import axios from 'axios';

export interface TranslationError {
  type: 'network' | 'cors' | 'blocked' | 'timeout' | 'unknown';
  message: string;
  needsProxy?: boolean;
}

export interface TranslationResult {
  targetLanguage: string;
  translatedText: string;
  languageName: string;
  error?: TranslationError;
}

export interface Language {
  code: string;
  name: string;
  nativeName: string;
}

// 支持的语言列表
export const SUPPORTED_LANGUAGES: Language[] = [
  { code: 'zh-cn', name: 'Chinese (Simplified) 简体中文', nativeName: '简体中文' },
  { code: 'zh-tw', name: 'Chinese (Traditional) 繁体中文', nativeName: '繁体中文' },
  { code: 'en', name: 'English 英语', nativeName: 'English' },
  { code: 'ja', name: 'Japanese 日语', nativeName: '日本語' },
  { code: 'ko', name: 'Korean 韩语', nativeName: '한국어' },
  { code: 'fr', name: 'French 法语', nativeName: 'Français' },
  { code: 'de', name: 'German 德语', nativeName: 'Deutsch' },
  { code: 'es', name: 'Spanish 西班牙语', nativeName: 'Español' },
  { code: 'it', name: 'Italian 意大利语', nativeName: 'Italiano' },
  { code: 'pt', name: 'Portuguese 葡萄牙语', nativeName: 'Português' },
  { code: 'ru', name: 'Russian 俄语', nativeName: 'Русский' },
  { code: 'uk', name: 'Ukrainian 乌克兰语', nativeName: 'Українська' },
  { code: 'ar', name: 'Arabic 阿拉伯语', nativeName: 'العربية' },
  { code: 'hi', name: 'Hindi 印地语', nativeName: 'हिन्दी' },
  { code: 'th', name: 'Thai 泰语', nativeName: 'ไทย' },
  { code: 'vi', name: 'Vietnamese 越南语', nativeName: 'Tiếng Việt' },
  { code: 'tr', name: 'Turkish 土耳其语', nativeName: 'Türkçe' },
  { code: 'pl', name: 'Polish 波兰语', nativeName: 'Polski' },
  { code: 'nl', name: 'Dutch 荷兰语', nativeName: 'Nederlands' },
  { code: 'sv', name: 'Swedish 瑞典语', nativeName: 'Svenska' },
  { code: 'da', name: 'Danish 丹麦语', nativeName: 'Dansk' },
  { code: 'no', name: 'Norwegian 挪威语', nativeName: 'Norsk' },
  { code: 'fi', name: 'Finnish 芬兰语', nativeName: 'Suomi' },
  { code: 'cs', name: 'Czech 捷克语', nativeName: 'Čeština' },
  { code: 'sk', name: 'Slovak 斯洛伐克语', nativeName: 'Slovenčina' },
  { code: 'hu', name: 'Hungarian 匈牙利语', nativeName: 'Magyar' },
  { code: 'ro', name: 'Romanian 罗马尼亚语', nativeName: 'Română' },
  { code: 'bg', name: 'Bulgarian 保加利亚语', nativeName: 'Български' },
  { code: 'hr', name: 'Croatian 克罗地亚语', nativeName: 'Hrvatski' },
  { code: 'sl', name: 'Slovenian 斯洛文尼亚语', nativeName: 'Slovenščina' },
  { code: 'et', name: 'Estonian 爱沙尼亚语', nativeName: 'Eesti' },
  { code: 'lv', name: 'Latvian 拉脱维亚语', nativeName: 'Latviešu' },
  { code: 'lt', name: 'Lithuanian 立陶宛语', nativeName: 'Lietuvių' },
  { code: 'mt', name: 'Maltese 马耳他语', nativeName: 'Malti' },
  { code: 'ga', name: 'Irish 爱尔兰语', nativeName: 'Gaeilge' },
];

// 常用语言
export const POPULAR_LANGUAGES = [
  'en', 'fr', 'de', 'it', 'es', 'ru', 'cs', 'pl', 'uk', 'zh-cn', 'zh-tw'
];

class TranslationService {
  private apiUrl = 'https://translate.googleapis.com/translate_a/single';

  private analyzeError(error: any): TranslationError {
    const errorMessage = error?.message || error?.toString() || '未知错误';
    const errorCode = error?.code;
    const status = error?.response?.status;

    if (errorMessage.includes('CORS') || 
        errorMessage.includes('blocked') ||
        errorMessage.includes('ERR_BLOCKED_BY_CLIENT') ||
        errorCode === 'ERR_NETWORK') {
      return {
        type: 'cors',
        message: '无法直接访问谷歌翻译，可能被网络阻止',
        needsProxy: true
      };
    }

    if (errorMessage.includes('timeout') || errorCode === 'ECONNABORTED') {
      return {
        type: 'timeout',
        message: '请求超时，网络连接较慢',
        needsProxy: true
      };
    }

    if (status === 403 || status === 429) {
      return {
        type: 'blocked',
        message: '访问被限制，可能需要代理或稍后重试',
        needsProxy: true
      };
    }

    if (status >= 500) {
      return {
        type: 'network',
        message: '服务器错误，请稍后重试'
      };
    }

    return {
      type: 'unknown',
      message: `翻译失败: ${errorMessage}`
    };
  }

  async translateText(
    text: string,
    targetLanguages: string[],
    sourceLanguage: string = 'auto'
  ): Promise<TranslationResult[]> {
    const results: TranslationResult[] = [];

    for (const targetLang of targetLanguages) {
      try {
        const response = await this.makeTranslationRequest(text, sourceLanguage, targetLang);
        
        // 正确处理谷歌翻译API返回的数据结构
        let translatedText = '';
        if (response.data && Array.isArray(response.data) && response.data[0]) {
          if (Array.isArray(response.data[0])) {
            // 合并所有翻译片段，保持完整格式
            translatedText = response.data[0]
              .map((segment: any[]) => segment && segment[0] ? segment[0] : '')
              .join('');
          } else {
            translatedText = response.data[0];
          }
        }
        
        if (!translatedText) {
          translatedText = '翻译失败';
        }
        
        const languageName = SUPPORTED_LANGUAGES.find(lang => lang.code === targetLang)?.name || targetLang;
        
        results.push({
          targetLanguage: targetLang,
          translatedText,
          languageName
        });
      } catch (error) {
        console.error(`Translation failed for ${targetLang}:`, error);
        const translationError = this.analyzeError(error);
        results.push({
          targetLanguage: targetLang,
          translatedText: translationError.message,
          languageName: SUPPORTED_LANGUAGES.find(lang => lang.code === targetLang)?.name || targetLang,
          error: translationError
        });
      }
      
      await this.delay(100);
    }

    return results;
  }

  async translateTextProxy(
    text: string,
    targetLanguages: string[],
    sourceLanguage: string = 'auto'
  ): Promise<TranslationResult[]> {
    const results: TranslationResult[] = [];

    const languageMapping: { [key: string]: string } = {
      'zh-cn': 'zh', 'zh-tw': 'zh-TW', 'ja': 'ja', 'ko': 'ko', 'en': 'en',
      'fr': 'fr', 'de': 'de', 'es': 'es', 'it': 'it', 'pt': 'pt', 'ru': 'ru'
    };

    for (const targetLang of targetLanguages) {
      try {
        const mappedTargetLang = languageMapping[targetLang] || targetLang;
        const mappedSourceLang = sourceLanguage === 'auto' ? 'en' : (languageMapping[sourceLanguage] || sourceLanguage);
        
        const response = await axios.get(`https://api.mymemory.translated.net/get`, {
          params: {
            q: text,
            langpair: `${mappedSourceLang}|${mappedTargetLang}`,
          },
          timeout: 10000
        });

        const translatedText = response.data?.responseData?.translatedText || '翻译失败';
        const languageName = SUPPORTED_LANGUAGES.find(lang => lang.code === targetLang)?.name || targetLang;
        
        results.push({
          targetLanguage: targetLang,
          translatedText: translatedText,
          languageName
        });
      } catch (error) {
        console.error(`Proxy translation failed for ${targetLang}:`, error);
        results.push({
          targetLanguage: targetLang,
          translatedText: `翻译失败: ${error}`,
          languageName: SUPPORTED_LANGUAGES.find(lang => lang.code === targetLang)?.name || targetLang
        });
      }
      
      await this.delay(200);
    }

    return results;
  }

  private async makeTranslationRequest(text: string, sourceLang: string, targetLang: string) {
    const params = new URLSearchParams({
      client: 'gtx',
      sl: sourceLang,
      tl: targetLang,
      dt: 't',
      ie: 'UTF-8',
      oe: 'UTF-8',
      tk: '1',
      q: text
    });

    return axios.get(`${this.apiUrl}?${params.toString()}`, {
      timeout: 10000,
      headers: {
        'Accept': 'application/json, text/plain, */*',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Charset': 'UTF-8'
      }
    });
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async detectLanguage(text: string): Promise<string> {
    try {
      const response = await this.makeTranslationRequest(text, 'auto', 'en');
      if (response.data && response.data[2]) {
        return response.data[2];
      }
      return 'auto';
    } catch (error) {
      console.error('Language detection failed:', error);
      return this.simpleLanguageDetection(text);
    }
  }

  private simpleLanguageDetection(text: string): string {
    if (/[\\u4e00-\\u9fff]/g.test(text)) {
      if (/[\\u4e00-\\u9fa5]/g.test(text) && !/[\\u3400-\\u4dbf\\uf900-\\ufaff]/g.test(text)) {
        return 'zh-cn';
      }
      return 'zh-tw';
    }
    if (/[\\u3040-\\u309f\\u30a0-\\u30ff]/g.test(text)) {
      return 'ja';
    }
    if (/[\\uac00-\\ud7af]/g.test(text)) {
      return 'ko';
    }
    if (/[\\u0600-\\u06ff]/g.test(text)) {
      return 'ar';
    }
    if (/[\\u0400-\\u04ff]/g.test(text)) {
      return 'ru';
    }
    return 'en';
  }
}

export const translationService = new TranslationService();