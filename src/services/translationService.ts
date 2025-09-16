import axios from 'axios';
import { AITranslationService } from './aiTranslationService';
import { bingTranslationService } from './bingTranslationService';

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
  confidence?: number;
  method?: 'google' | 'proxy' | 'ai' | 'bing';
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
  private aiService = new AITranslationService({
    apiKey: 'sk-eocbxqvkwhykgatibqwplhnzozbgoxmxpzbttfvrccylpxxa',
    embeddingModel: 'netease-youdao/bce-embedding-base_v1',
    translationModel: 'tencent/Hunyuan-MT-7B',
    baseUrl: 'https://api.siliconflow.cn'
  });

  private analyzeError(error: any): TranslationError {
    const errorMessage = error?.message || error?.toString() || '未知错误';
    const errorCode = error?.code;
    const status = error?.response?.status;
    const responseData = error?.response?.data;

    // 检查是否是"PLEASE SELECT TWO DISTINCT LANGUAGES"错误
    if (responseData && typeof responseData === 'string' && 
        responseData.includes('PLEASE SELECT TWO DISTINCT LANGUAGES')) {
      return {
        type: 'blocked',
        message: '源语言和目标语言相同，请选择不同的语言',
        needsProxy: false
      };
    }

    // 检查是否是网络阻止错误
    if (errorMessage.includes('CORS') || 
        errorMessage.includes('blocked') ||
        errorMessage.includes('ERR_BLOCKED_BY_CLIENT') ||
        errorMessage.includes('ERR_NETWORK') ||
        errorCode === 'ERR_NETWORK' ||
        errorCode === 'ERR_INTERNET_DISCONNECTED') {
      return {
        type: 'cors',
        message: '无法直接访问谷歌翻译，可能被网络阻止',
        needsProxy: true
      };
    }

    // 检查超时错误
    if (errorMessage.includes('timeout') || 
        errorCode === 'ECONNABORTED' ||
        errorCode === 'ETIMEDOUT') {
      return {
        type: 'timeout',
        message: '请求超时，网络连接较慢',
        needsProxy: true
      };
    }

    // 检查访问限制错误
    if (status === 403 || status === 429 || status === 503) {
      return {
        type: 'blocked',
        message: '访问被限制，可能需要代理或稍后重试',
        needsProxy: true
      };
    }

    // 检查服务器错误
    if (status >= 500) {
      return {
        type: 'network',
        message: '服务器错误，请稍后重试'
      };
    }

    // 检查客户端错误
    if (status >= 400 && status < 500) {
      return {
        type: 'blocked',
        message: `请求错误 (${status})，请检查输入内容`,
        needsProxy: false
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

    // 过滤掉与源语言相同的目标语言
    const filteredTargetLanguages = targetLanguages.filter(targetLang => {
      if (sourceLanguage === 'auto') return true;
      return targetLang !== sourceLanguage;
    });

    // 如果没有有效的目标语言，返回错误
    if (filteredTargetLanguages.length === 0) {
      return targetLanguages.map(targetLang => ({
        targetLanguage: targetLang,
        translatedText: '源语言和目标语言相同，请选择不同的语言',
        languageName: SUPPORTED_LANGUAGES.find(lang => lang.code === targetLang)?.name || targetLang,
        error: {
          type: 'blocked',
          message: '源语言和目标语言相同，请选择不同的语言',
          needsProxy: false
        }
      }));
    }

    for (const targetLang of filteredTargetLanguages) {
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

    // 过滤掉与源语言相同的目标语言
    const filteredTargetLanguages = targetLanguages.filter(targetLang => {
      if (sourceLanguage === 'auto') return true;
      return targetLang !== sourceLanguage;
    });

    // 如果没有有效的目标语言，返回错误
    if (filteredTargetLanguages.length === 0) {
      return targetLanguages.map(targetLang => ({
        targetLanguage: targetLang,
        translatedText: '源语言和目标语言相同，请选择不同的语言',
        languageName: SUPPORTED_LANGUAGES.find(lang => lang.code === targetLang)?.name || targetLang,
        error: {
          type: 'blocked',
          message: '源语言和目标语言相同，请选择不同的语言',
          needsProxy: false
        }
      }));
    }

    const languageMapping: { [key: string]: string } = {
      'zh-cn': 'zh', 'zh-tw': 'zh-TW', 'ja': 'ja', 'ko': 'ko', 'en': 'en',
      'fr': 'fr', 'de': 'de', 'es': 'es', 'it': 'it', 'pt': 'pt', 'ru': 'ru',
      'ar': 'ar', 'hi': 'hi', 'th': 'th', 'vi': 'vi', 'tr': 'tr', 'pl': 'pl',
      'nl': 'nl', 'sv': 'sv', 'da': 'da', 'no': 'no', 'fi': 'fi', 'cs': 'cs',
      'sk': 'sk', 'hu': 'hu', 'ro': 'ro', 'bg': 'bg', 'hr': 'hr', 'sl': 'sl',
      'et': 'et', 'lv': 'lv', 'lt': 'lt', 'mt': 'mt', 'ga': 'ga', 'uk': 'uk'
    };

    for (const targetLang of filteredTargetLanguages) {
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

        let translatedText = response.data?.responseData?.translatedText || '翻译失败';
        
        // 检查是否是错误消息
        if (translatedText.includes('PLEASE SELECT TWO DISTINCT LANGUAGES')) {
          translatedText = '源语言和目标语言相同，请选择不同的语言';
        }
        
        // 修复HTML实体编码和换行符问题
        translatedText = translatedText
          .replace(/&#10;/g, '\n')  // 替换HTML实体编码的换行符
          .replace(/&lt;/g, '<')    // 替换HTML实体编码的小于号
          .replace(/&gt;/g, '>')    // 替换HTML实体编码的大于号
          .replace(/&amp;/g, '&')   // 替换HTML实体编码的与符号
          .replace(/&quot;/g, '"')  // 替换HTML实体编码的引号
          .replace(/&#39;/g, "'");  // 替换HTML实体编码的单引号
        
        const languageName = SUPPORTED_LANGUAGES.find(lang => lang.code === targetLang)?.name || targetLang;
        
        results.push({
          targetLanguage: targetLang,
          translatedText: translatedText,
          languageName
        });
      } catch (error) {
        console.error(`Proxy translation failed for ${targetLang}:`, error);
        const translationError = this.analyzeError(error);
        results.push({
          targetLanguage: targetLang,
          translatedText: translationError.message,
          languageName: SUPPORTED_LANGUAGES.find(lang => lang.code === targetLang)?.name || targetLang,
          error: translationError
        });
      }
      
      await this.delay(200);
    }

    return results;
  }

  async translateTextAI(
    text: string,
    targetLanguages: string[],
    sourceLanguage: string = 'auto'
  ): Promise<TranslationResult[]> {
    try {
      const aiResults = await this.aiService.translateText(text, targetLanguages, sourceLanguage);
      
      return aiResults.map(result => ({
        targetLanguage: result.targetLanguage,
        translatedText: result.translatedText,
        languageName: result.languageName,
        confidence: result.confidence,
        method: 'ai' as const,
        error: result.error ? {
          type: 'unknown' as const,
          message: result.error.message
        } : undefined
      }));
    } catch (error) {
      console.error('AI translation service failed:', error);
      return targetLanguages.map(targetLang => ({
        targetLanguage: targetLang,
        translatedText: `AI翻译服务暂时不可用: ${error instanceof Error ? error.message : '未知错误'}`,
        languageName: SUPPORTED_LANGUAGES.find(lang => lang.code === targetLang)?.name || targetLang,
        method: 'ai' as const,
        error: {
          type: 'unknown',
          message: `AI翻译服务暂时不可用: ${error instanceof Error ? error.message : '未知错误'}`
        }
      }));
    }
  }

  async translateTextBing(
    text: string,
    targetLanguages: string[],
    sourceLanguage: string = 'auto'
  ): Promise<TranslationResult[]> {
    try {
      const results: TranslationResult[] = [];

      for (const targetLang of targetLanguages) {
        try {
          const result = await bingTranslationService.translate(text, sourceLanguage, targetLang);
          const languageName = SUPPORTED_LANGUAGES.find(lang => lang.code === targetLang)?.name || targetLang;
          
          results.push({
            targetLanguage: targetLang,
            translatedText: result.translatedText,
            languageName,
            method: 'bing' as const
          });
        } catch (error) {
          console.error(`Bing Translation failed for ${targetLang}:`, error);
          const translationError = this.analyzeError(error);
          results.push({
            targetLanguage: targetLang,
            translatedText: translationError.message,
            languageName: SUPPORTED_LANGUAGES.find(lang => lang.code === targetLang)?.name || targetLang,
            error: translationError,
            method: 'bing' as const
          });
        }
        
        await this.delay(100);
      }

      return results;
    } catch (error) {
      console.error('Bing translation service failed:', error);
      return targetLanguages.map(targetLang => ({
        targetLanguage: targetLang,
        translatedText: `Bing翻译服务暂时不可用: ${error instanceof Error ? error.message : '未知错误'}`,
        languageName: SUPPORTED_LANGUAGES.find(lang => lang.code === targetLang)?.name || targetLang,
        method: 'bing' as const,
        error: {
          type: 'unknown',
          message: `Bing翻译服务暂时不可用: ${error instanceof Error ? error.message : '未知错误'}`
        }
      }));
    }
  }

  // AI语言检测
  async detectLanguageAI(text: string): Promise<string> {
    try {
      const result = await this.aiService.detectLanguage(text);
      return result.language;
    } catch (error) {
      console.warn('AI language detection failed:', error);
      throw error;
    }
  }

  // Bing语言检测（使用Google翻译API）
  async detectLanguageBing(text: string): Promise<string> {
    try {
      // 使用Google翻译API进行语言检测
      const response = await this.makeTranslationRequest(text, 'auto', 'en');
      
      if (response.data && response.data[2]) {
        const detectedLang = response.data[2];
        return this.normalizeLanguageCode(detectedLang);
      }
      
      throw new Error('Bing detection failed');
    } catch (error) {
      console.warn('Bing language detection failed:', error);
      throw error;
    }
  }

  // 获取AI服务配置
  getAIConfig() {
    return this.aiService.getConfig();
  }

  // 更新AI服务配置
  updateAIConfig(config: any) {
    this.aiService.updateConfig(config);
  }

  // 测试AI服务连接
  async testAIConnection() {
    return await this.aiService.testConnection();
  }

  // 测试AI语言检测
  async testAILanguageDetection() {
    return await this.aiService.testLanguageDetection();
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
    // 优先使用Bing检测
    try {
      const bingDetection = await this.detectLanguageBing(text);
      if (bingDetection && bingDetection !== 'auto') {
        return bingDetection;
      }
    } catch (error) {
      console.warn('Bing language detection failed:', error);
    }
    
    // 如果Bing检测失败，使用AI检测
    try {
      const aiDetection = await this.detectLanguageAI(text);
      if (aiDetection && aiDetection !== 'auto') {
        return aiDetection;
      }
    } catch (error) {
      console.warn('AI language detection failed:', error);
    }
    
    // 如果都失败，使用简单的本地检测
    return this.simpleLocalDetection(text);
  }

  // 简单的本地语言检测
  private simpleLocalDetection(text: string): string {
    const cleanText = text.trim();
    if (!cleanText) return 'auto';
    
    // 检测中文字符
    if (/[\u4e00-\u9fff]/.test(cleanText)) {
      // 检测繁体中文特征
      if (/[\u3400-\u4dbf\uf900-\ufaff]/.test(cleanText)) {
        return 'zh-tw';
      }
      return 'zh-cn';
    }
    
    // 检测日文
    if (/[\u3040-\u309f\u30a0-\u30ff]/.test(cleanText)) {
      return 'ja';
    }
    
    // 检测韩文
    if (/[\uac00-\ud7af]/.test(cleanText)) {
      return 'ko';
    }
    
    // 检测阿拉伯文
    if (/[\u0600-\u06ff]/.test(cleanText)) {
      return 'ar';
    }
    
    // 检测俄文
    if (/[\u0400-\u04ff]/.test(cleanText)) {
      return 'ru';
    }
    
    // 检测泰文
    if (/[\u0e00-\u0e7f]/.test(cleanText)) {
      return 'th';
    }
    
    // 检测印地文
    if (/[\u0900-\u097f]/.test(cleanText)) {
      return 'hi';
    }
    
    // 检测拉丁文字（默认为英文）
    if (/[a-zA-Z]/.test(cleanText)) {
      return 'en';
    }
    
    return 'auto';
  }





  private normalizeLanguageCode(langCode: string): string {
    const mapping: { [key: string]: string } = {
      'zh': 'zh-cn',
      'zh-CN': 'zh-cn',
      'zh-TW': 'zh-tw',
      'zh-HK': 'zh-tw',
      'ja': 'ja',
      'ko': 'ko',
      'en': 'en',
      'fr': 'fr',
      'de': 'de',
      'es': 'es',
      'it': 'it',
      'pt': 'pt',
      'ru': 'ru',
      'ar': 'ar',
      'hi': 'hi',
      'th': 'th',
      'vi': 'vi',
      'tr': 'tr',
      'pl': 'pl',
      'nl': 'nl',
      'sv': 'sv',
      'da': 'da',
      'no': 'no',
      'fi': 'fi',
      'cs': 'cs',
      'sk': 'sk',
      'hu': 'hu',
      'ro': 'ro',
      'bg': 'bg',
      'hr': 'hr',
      'sl': 'sl',
      'et': 'et',
      'lv': 'lv',
      'lt': 'lt',
      'mt': 'mt',
      'ga': 'ga',
      'uk': 'uk'
    };
    
    return mapping[langCode] || langCode.toLowerCase();
  }
}

export const translationService = new TranslationService();