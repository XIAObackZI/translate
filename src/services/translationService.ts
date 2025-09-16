import axios from 'axios';
import { AITranslationService } from './aiTranslationService';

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
  method?: 'google' | 'proxy' | 'ai';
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

  // AI语言检测
  async detectLanguageAI(text: string): Promise<string> {
    try {
      const result = await this.aiService.detectLanguage(text);
      return result.language;
    } catch (error) {
      console.warn('AI language detection failed, falling back to local detection:', error);
      return this.detectLanguage(text);
    }
  }

  // Bing语言检测
  async detectLanguageBing(text: string): Promise<string> {
    try {
      // 使用Bing翻译API进行语言检测
      const response = await axios.post('https://api.cognitive.microsofttranslator.com/detect', 
        [{ text }], 
        {
          params: {
            'api-version': '3.0'
          },
          headers: {
            'Ocp-Apim-Subscription-Key': 'your-bing-key', // 这里需要配置Bing API密钥
            'Content-Type': 'application/json'
          },
          timeout: 5000
        }
      );

      if (response.data && response.data[0] && response.data[0].language) {
        const detectedLang = response.data[0].language;
        return this.normalizeLanguageCode(detectedLang);
      }
      
      throw new Error('Bing detection failed');
    } catch (error) {
      console.warn('Bing language detection failed, falling back to local detection:', error);
      return this.detectLanguage(text);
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
    // 首先使用本地检测，速度快且准确
    const localDetection = this.enhancedLocalDetection(text);
    
    // 如果本地检测结果明确，直接返回
    if (localDetection.confidence > 0.8) {
      return localDetection.language;
    }
    
    // 对于模糊的文本，使用在线检测
    try {
      // 优先使用备用翻译服务的检测API
      const onlineDetection = await this.detectLanguageOnline(text);
      if (onlineDetection) {
        return onlineDetection;
      }
    } catch (error) {
      console.warn('Online language detection failed, using local detection:', error);
    }
    
    // 如果在线检测失败，返回本地检测结果
    return localDetection.language;
  }

  private async detectLanguageOnline(text: string): Promise<string | null> {
    try {
      // 使用备用翻译服务的语言检测
      const response = await axios.get('https://api.mymemory.translated.net/detect', {
        params: { q: text },
        timeout: 5000
      });
      
      if (response.data?.responseData?.language) {
        const detectedLang = response.data.responseData.language;
        // 转换为我们的语言代码格式
        return this.normalizeLanguageCode(detectedLang);
      }
    } catch (error) {
      console.warn('MyMemory detection failed:', error);
    }
    
    // 备用方案：使用谷歌翻译检测
    try {
      const response = await this.makeTranslationRequest(text, 'auto', 'en');
      if (response.data && response.data[2]) {
        return this.normalizeLanguageCode(response.data[2]);
      }
    } catch (error) {
      console.warn('Google detection failed:', error);
    }
    
    return null;
  }

  private enhancedLocalDetection(text: string): { language: string; confidence: number } {
    const cleanText = text.trim();
    if (!cleanText) return { language: 'auto', confidence: 0 };
    
    // 统计各种字符的数量
    const stats = this.analyzeTextCharacters(cleanText);
    
    // 计算每种语言的置信度
    const scores = this.calculateLanguageScores(stats, cleanText);
    
    // 返回置信度最高的语言
    const bestMatch = Object.entries(scores).reduce((a, b) => scores[a[0]] > scores[b[0]] ? a : b);
    
    return {
      language: bestMatch[0],
      confidence: bestMatch[1]
    };
  }

  private analyzeTextCharacters(text: string) {
    return {
      chinese: (text.match(/[\u4e00-\u9fff]/g) || []).length,
      chineseTraditional: (text.match(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g) || []).length,
      chineseSimplified: (text.match(/[\u4e00-\u9fa5]/g) || []).length,
      japanese: (text.match(/[\u3040-\u309f\u30a0-\u30ff]/g) || []).length,
      korean: (text.match(/[\uac00-\ud7af]/g) || []).length,
      arabic: (text.match(/[\u0600-\u06ff]/g) || []).length,
      cyrillic: (text.match(/[\u0400-\u04ff]/g) || []).length,
      thai: (text.match(/[\u0e00-\u0e7f]/g) || []).length,
      devanagari: (text.match(/[\u0900-\u097f]/g) || []).length,
      latin: (text.match(/[a-zA-Z]/g) || []).length,
      total: text.length
    };
  }

  private calculateLanguageScores(stats: any, text: string): { [key: string]: number } {
    const scores: { [key: string]: number } = {};
    
    // 中文检测
    if (stats.chinese > 0) {
      const chineseRatio = stats.chinese / stats.total;
      if (stats.chineseTraditional > stats.chineseSimplified * 0.3) {
        scores['zh-tw'] = chineseRatio * 0.9;
      } else {
        scores['zh-cn'] = chineseRatio * 0.95;
      }
    }
    
    // 日文检测
    if (stats.japanese > 0) {
      scores['ja'] = (stats.japanese / stats.total) * 0.9;
    }
    
    // 韩文检测
    if (stats.korean > 0) {
      scores['ko'] = (stats.korean / stats.total) * 0.9;
    }
    
    // 阿拉伯文检测
    if (stats.arabic > 0) {
      scores['ar'] = (stats.arabic / stats.total) * 0.9;
    }
    
    // 俄文检测
    if (stats.cyrillic > 0) {
      scores['ru'] = (stats.cyrillic / stats.total) * 0.9;
    }
    
    // 泰文检测
    if (stats.thai > 0) {
      scores['th'] = (stats.thai / stats.total) * 0.9;
    }
    
    // 印地文检测
    if (stats.devanagari > 0) {
      scores['hi'] = (stats.devanagari / stats.total) * 0.9;
    }
    
    // 拉丁文字检测（优化后的逻辑）
    if (stats.latin > 0) {
      const latinRatio = stats.latin / stats.total;
      if (latinRatio > 0.5) { // 降低阈值，提高检测敏感度
        // 通过常见词汇判断具体语言
        const language = this.detectLatinLanguage(text);
        scores[language] = latinRatio * 0.85;
      }
    }
    
    // 如果没有明确的语言特征，默认为英文
    if (Object.keys(scores).length === 0) {
      scores['en'] = 0.6; // 提高英文默认分数
    }
    
    return scores;
  }

  private detectLatinLanguage(text: string): string {
    const lowerText = text.toLowerCase();
    
    // 简化的语言检测 - 基于特征词汇
    const languagePatterns = {
      'en': ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'up', 'about', 'into', 'through', 'during', 'before', 'after', 'above', 'below', 'between', 'among', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'can', 'must', 'shall', 'hello', 'world', 'time', 'person', 'year', 'way', 'day', 'thing', 'man', 'woman', 'place', 'work', 'week', 'case', 'point', 'good', 'new', 'first', 'last', 'long', 'great', 'little', 'own', 'other', 'old', 'right', 'big', 'high', 'different', 'small', 'large', 'next', 'early', 'young', 'important', 'few', 'public', 'same', 'able', 'very', 'also', 'just', 'only', 'now', 'here', 'there', 'where', 'when', 'why', 'how', 'all', 'any', 'both', 'each', 'more', 'most', 'some', 'such', 'no', 'nor', 'not', 'too', 'so', 'then', 'well'],
      'fr': ['le', 'la', 'les', 'de', 'du', 'des', 'et', 'est', 'que', 'pour', 'avec', 'sur', 'dans', 'par', 'un', 'une', 'ce', 'cette', 'ces', 'son', 'sa', 'ses', 'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'notre', 'nos', 'votre', 'vos', 'leur', 'leurs', 'bonjour', 'monde'],
      'de': ['der', 'die', 'das', 'und', 'ist', 'nicht', 'mit', 'von', 'zu', 'auf', 'für', 'als', 'eine', 'ein', 'den', 'dem', 'des', 'im', 'am', 'zur', 'zum', 'beim', 'vom', 'ins', 'ans', 'durch', 'über', 'unter', 'zwischen', 'hallo', 'welt'],
      'es': ['el', 'la', 'los', 'las', 'de', 'del', 'y', 'es', 'que', 'para', 'con', 'por', 'en', 'un', 'una', 'se', 'le', 'lo', 'te', 'me', 'nos', 'os', 'su', 'sus', 'mi', 'mis', 'tu', 'tus', 'nuestro', 'nuestra', 'nuestros', 'nuestras', 'hola', 'mundo'],
      'it': ['il', 'la', 'lo', 'gli', 'le', 'di', 'del', 'e', 'è', 'che', 'per', 'con', 'da', 'in', 'un', 'una', 'si', 'mi', 'ti', 'ci', 'vi', 'li', 'su', 'sui', 'sulla', 'sulle', 'sugli', 'sulle', 'tra', 'fra', 'ciao', 'mondo'],
      'pt': ['o', 'a', 'os', 'as', 'de', 'do', 'da', 'e', 'é', 'que', 'para', 'com', 'por', 'em', 'um', 'uma', 'se', 'me', 'te', 'nos', 'vos', 'lhe', 'lhes', 'seu', 'sua', 'seus', 'suas', 'meu', 'minha', 'meus', 'minhas', 'olá', 'mundo'],
      'ru': ['и', 'в', 'на', 'с', 'по', 'для', 'от', 'до', 'из', 'к', 'о', 'у', 'за', 'при', 'через', 'над', 'под', 'между', 'без', 'около', 'возле', 'вокруг', 'внутри', 'снаружи', 'перед', 'после', 'во', 'со', 'об', 'обо', 'привет', 'мир'],
      'nl': ['de', 'het', 'een', 'en', 'van', 'op', 'in', 'te', 'voor', 'met', 'aan', 'door', 'over', 'uit', 'bij', 'naar', 'tussen', 'onder', 'boven', 'achter', 'voor', 'binnen', 'buiten', 'rond', 'langs', 'via', 'zonder', 'hallo', 'wereld'],
      'sv': ['och', 'att', 'det', 'som', 'på', 'av', 'för', 'med', 'till', 'från', 'om', 'i', 'är', 'en', 'ett', 'den', 'det', 'de', 'han', 'hon', 'vi', 'ni', 'de', 'sig', 'sin', 'sitt', 'sina', 'min', 'mitt', 'mina', 'hej', 'värld'],
      'da': ['og', 'at', 'det', 'som', 'på', 'av', 'för', 'med', 'til', 'fra', 'om', 'i', 'er', 'en', 'et', 'den', 'det', 'de', 'han', 'hun', 'vi', 'i', 'de', 'sig', 'sin', 'sit', 'sine', 'min', 'mit', 'mine', 'hej', 'verden'],
      'no': ['og', 'at', 'det', 'som', 'på', 'av', 'for', 'med', 'til', 'fra', 'om', 'i', 'er', 'en', 'et', 'den', 'det', 'de', 'han', 'hun', 'vi', 'dere', 'de', 'seg', 'sin', 'sitt', 'sine', 'min', 'mitt', 'mine', 'hei', 'verden'],
      'fi': ['ja', 'että', 'se', 'joka', 'päällä', 'varten', 'kanssa', 'ilman', 'yli', 'alla', 'keskellä', 'edessä', 'takana', 'vieressä', 'lähellä', 'kaukana', 'sisällä', 'ulkona', 'ympärillä', 'läpi', 'pitkin', 'vastaan', 'hei', 'maailma'],
      'pl': ['i', 'że', 'to', 'co', 'na', 'z', 'dla', 'od', 'do', 'przez', 'w', 'o', 'u', 'za', 'przy', 'nad', 'pod', 'między', 'bez', 'około', 'wokół', 'wewnątrz', 'na zewnątrz', 'przed', 'po', 'w', 'z', 'o', 'cześć', 'świat'],
      'cs': ['a', 'že', 'to', 'co', 'na', 'z', 'pro', 'od', 'do', 'přes', 'v', 'o', 'u', 'za', 'při', 'nad', 'pod', 'mezi', 'bez', 'kolem', 'kolem', 'uvnitř', 'venku', 'před', 'po', 've', 'ze', 'o', 'ahoj', 'svět'],
      'sk': ['a', 'že', 'to', 'čo', 'na', 'z', 'pre', 'od', 'do', 'cez', 'v', 'o', 'u', 'za', 'pri', 'nad', 'pod', 'medzi', 'bez', 'okolo', 'okolo', 'vnútri', 'vonku', 'pred', 'po', 'vo', 'zo', 'o', 'ahoj', 'svet'],
      'hu': ['és', 'hogy', 'az', 'ami', 'a', 'fel', 'alatt', 'között', 'keresztül', 'nélkül', 'felett', 'mögött', 'mellett', 'közel', 'távol', 'belül', 'kívül', 'körül', 'át', 'mentén', 'ellen', 'ellenben', 'szia', 'világ'],
      'ro': ['și', 'că', 'care', 'pe', 'de', 'pentru', 'cu', 'fără', 'peste', 'sub', 'printre', 'lângă', 'deasupra', 'dedesubt', 'între', 'fără', 'în jurul', 'în jurul', 'înăuntru', 'afară', 'înainte', 'după', 'salut', 'lume'],
      'bg': ['и', 'че', 'което', 'на', 'от', 'за', 'с', 'без', 'над', 'под', 'между', 'до', 'около', 'около', 'вътре', 'вън', 'пред', 'след', 'в', 'с', 'о', 'здравей', 'свят'],
      'hr': ['i', 'da', 'što', 'na', 'od', 'za', 's', 'bez', 'preko', 'pod', 'između', 'do', 'oko', 'oko', 'unutar', 'izvan', 'ispred', 'nakon', 'u', 's', 'o', 'bok', 'svijet'],
      'sl': ['in', 'da', 'kar', 'na', 'od', 'za', 'z', 'brez', 'čez', 'pod', 'med', 'do', 'okoli', 'okoli', 'znotraj', 'zunaj', 'pred', 'po', 'v', 'z', 'o', 'pozdravljeni', 'svet'],
      'et': ['ja', 'et', 'mis', 'peal', 'alt', 'jaoks', 'koos', 'ilma', 'üle', 'all', 'vahel', 'taga', 'kõrval', 'lähedal', 'kaugel', 'sees', 'väljas', 'ümber', 'läbi', 'mööda', 'vastu', 'tere', 'maailm'],
      'lv': ['un', 'ka', 'kas', 'uz', 'no', 'priekš', 'ar', 'bez', 'pāri', 'zem', 'starp', 'aiz', 'blakus', 'tuvu', 'tālu', 'iekšā', 'ārā', 'apkārt', 'cauri', 'gar', 'pret', 'sveiki', 'pasaule'],
      'lt': ['ir', 'kad', 'kas', 'ant', 'iš', 'dėl', 'su', 'be', 'per', 'po', 'tarp', 'už', 'šalia', 'arti', 'toli', 'viduje', 'lauke', 'aplink', 'per', 'palei', 'prieš', 'labas', 'pasaulis'],
      'mt': ['u', 'li', 'dak', 'fuq', 'minn', 'għal', 'ma', 'mingħajr', 'fuq', 'taħt', 'bejn', 'wara', 'ġewwa', 'barra', 'madwar', 'minn ġewwa', 'minn barra', 'qabel', 'wara', 'bonġu', 'dinja'],
      'ga': ['agus', 'go', 'a', 'ar', 'ó', 'do', 'le', 'gan', 'thar', 'faoi', 'idir', 'taobh thiar', 'in aice', 'gar', 'i bhfad', 'istigh', 'amuigh', 'timpeall', 'trí', 'feadh', 'i gcoinne', 'dia dhuit', 'domhan']
    };
    
    let maxScore = 0;
    let detectedLang = 'en'; // 默认英文
    
    // 计算每种语言的得分
    for (const [lang, patterns] of Object.entries(languagePatterns)) {
      let score = 0;
      
      // 计算匹配的词汇数量
      for (const pattern of patterns) {
        if (lowerText.includes(pattern)) {
          score += 1;
        }
      }
      
      // 计算匹配率
      const matchRate = score / patterns.length;
      
      if (matchRate > maxScore) {
        maxScore = matchRate;
        detectedLang = lang;
      }
    }
    
    // 如果得分太低，默认返回英文
    if (maxScore < 0.01) {
    return 'en';
    }
    
    return detectedLang;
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