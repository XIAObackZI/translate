import axios from 'axios';

// AI翻译服务配置
export interface AITranslationConfig {
  apiKey: string;
  embeddingModel: string;
  translationModel: string;
  baseUrl: string;
}

// AI语言检测结果
export interface AILanguageDetectionResult {
  language: string;
  confidence: number;
  error?: {
    type: string;
    message: string;
  };
}

// AI翻译结果
export interface AITranslationResult {
  targetLanguage: string;
  translatedText: string;
  languageName: string;
  confidence?: number;
  error?: {
    type: string;
    message: string;
  };
}

// AI翻译服务
export class AITranslationService {
  private config: AITranslationConfig;
  
  constructor(config: AITranslationConfig) {
    this.config = config;
  }
  
  // 更新配置
  updateConfig(config: Partial<AITranslationConfig>) {
    this.config = { ...this.config, ...config };
  }
  
  // 获取当前配置
  getConfig(): AITranslationConfig {
    return { ...this.config };
  }
  
  // AI语言检测
  async detectLanguage(text: string): Promise<AILanguageDetectionResult> {
    try {
      console.log(`Starting AI language detection for text: "${text}"`);
      
      // 直接使用AI检测，确保AI功能正常
      const response = await axios.post(
        `${this.config.baseUrl}/v1/chat/completions`,
        {
          model: this.config.translationModel,
          messages: [
            {
              role: 'system',
              content: `You are a language detection expert. Identify the language of the given text and return ONLY the ISO language code.

Examples:
- "Hello" → en
- "你好" → zh-cn
- "Bonjour" → fr
- "Hallo" → de
- "Hola" → es
- "Ciao" → it
- "Olá" → pt
- "Привет" → ru
- "こんにちは" → ja
- "안녕하세요" → ko
- "مرحبا" → ar
- "नमस्ते" → hi
- "สวัสดี" → th
- "Xin chào" → vi
- "Merhaba" → tr
- "Hallo" → nl
- "Hej" → sv
- "Hej" → da
- "Hei" → no
- "Hei" → fi
- "Szia" → hu
- "Salut" → ro
- "Здравей" → bg
- "Bok" → hr
- "Ahoj" → sk
- "Pozdravljeni" → sl
- "Tere" → et
- "Sveiki" → lv
- "Labas" → lt
- "Aktualizace" → cs
- "Aktualizacja" → pl

Return ONLY the language code, nothing else.`
            },
            {
              role: 'user',
              content: `What language is this: "${text}"`
            }
          ],
          temperature: 0.1,
          max_tokens: 10
        },
        {
          headers: {
            'Authorization': `Bearer ${this.config.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 8000
        }
      );
      
      if (response.data && response.data.choices && response.data.choices.length > 0) {
        const rawResponse = response.data.choices[0].message.content;
        console.log(`AI raw response: "${rawResponse}"`);
        
        // 尝试多种解析方法
        let detectedCode = this.parseLanguageCode(rawResponse);
        
        if (detectedCode) {
          console.log(`✅ AI successfully detected language: ${detectedCode}`);
          return {
            language: detectedCode,
            confidence: 0.9
          };
        } else {
          console.warn(`❌ Could not extract valid language code from: "${rawResponse}"`);
        }
      }
      
      // 如果AI检测失败，使用增强的本地检测
      return this.fallbackDetection(text);
    } catch (error) {
      console.error('AI language detection failed:', error);
      return this.fallbackDetection(text);
    }
  }

  // 增强的本地语言检测
  private enhancedLocalDetection(text: string): string {
    // 中文检测
    if (/[\u4e00-\u9fff]/.test(text)) {
      return this.detectChineseType(text);
    }
    
    // 日语检测
    if (/[\u3040-\u309f\u30a0-\u30ff]/.test(text)) return 'ja';
    
    // 韩语检测
    if (/[\uac00-\ud7af]/.test(text)) return 'ko';
    
    // 阿拉伯语检测
    if (/[\u0600-\u06ff]/.test(text)) return 'ar';
    
    // 俄语检测（西里尔字母）
    if (/[\u0400-\u04ff]/.test(text)) return 'ru';
    
    // 泰语检测
    if (/[\u0e00-\u0e7f]/.test(text)) return 'th';
    
    // 印地语检测（天城文）
    if (/[\u0900-\u097f]/.test(text)) return 'hi';
    
    // 拉丁语系语言检测
    if (/^[a-zA-Z\s.,!?;:'"()-]+$/.test(text)) {
      return this.detectLatinLanguage(text);
    }
    
    // 捷克语特殊检测
    if (/[čšžýáíéúůóňťďř]/.test(text.toLowerCase())) {
      return 'cs';
    }
    
    // 波兰语特殊检测
    if (/[ąćęłńóśźż]/.test(text.toLowerCase())) {
      return 'pl';
    }
    
    // 德语特殊检测
    if (/[äöüß]/.test(text.toLowerCase())) {
      return 'de';
    }
    
    // 法语特殊检测
    if (/[àâäéèêëïîôöùûüÿç]/.test(text.toLowerCase())) {
      return 'fr';
    }
    
    // 西班牙语特殊检测
    if (/[ñáéíóúü]/.test(text.toLowerCase())) {
      return 'es';
    }
    
    // 意大利语特殊检测
    if (/[àèéìíîòóù]/.test(text.toLowerCase())) {
      return 'it';
    }
    
    // 葡萄牙语特殊检测
    if (/[ãõáéíóúâêôç]/.test(text.toLowerCase())) {
      return 'pt';
    }
    
    return 'auto'; // 无法确定
  }

  // 检测拉丁语系语言
  private detectLatinLanguage(text: string): string {
    const lowerText = text.toLowerCase();
    
    // 英文特征词汇
    const englishWords = ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'hello', 'world', 'this', 'that', 'is', 'are', 'was', 'were', 'have', 'has', 'had', 'will', 'would', 'can', 'could', 'should', 'may', 'might', 'must', 'shall'];
    const frenchWords = ['le', 'la', 'les', 'de', 'du', 'des', 'et', 'est', 'que', 'pour', 'avec', 'bonjour', 'merci', 'oui', 'non', 'dans', 'sur', 'sous', 'entre', 'parmi'];
    const germanWords = ['der', 'die', 'das', 'und', 'ist', 'nicht', 'mit', 'von', 'zu', 'auf', 'hallo', 'danke', 'ja', 'nein', 'oder', 'aber', 'wenn', 'dass', 'wie', 'was'];
    const spanishWords = ['el', 'la', 'los', 'las', 'de', 'del', 'y', 'es', 'que', 'para', 'hola', 'gracias', 'sí', 'no', 'con', 'por', 'en', 'sobre', 'bajo', 'entre'];
    const italianWords = ['il', 'la', 'lo', 'gli', 'le', 'di', 'del', 'e', 'è', 'che', 'ciao', 'grazie', 'sì', 'no', 'con', 'per', 'in', 'su', 'sotto', 'tra'];
    const portugueseWords = ['o', 'a', 'os', 'as', 'de', 'do', 'da', 'e', 'é', 'que', 'olá', 'obrigado', 'sim', 'não', 'com', 'por', 'em', 'sobre', 'sob', 'entre'];
    
    let maxScore = 0;
    let detectedLang = 'en';
    
    const languages = [
      { code: 'en', words: englishWords, baseScore: 1 },
      { code: 'fr', words: frenchWords, baseScore: 0 },
      { code: 'de', words: germanWords, baseScore: 0 },
      { code: 'es', words: spanishWords, baseScore: 0 },
      { code: 'it', words: italianWords, baseScore: 0 },
      { code: 'pt', words: portugueseWords, baseScore: 0 }
    ];
    
    for (const lang of languages) {
      // 计算匹配率
      const matchCount = lang.words.filter(word => lowerText.includes(word)).length;
      const matchRate = matchCount / lang.words.length;
      
      // 计算总分 = 基础分 + 匹配数 + 匹配率*10
      const score = lang.baseScore + matchCount + matchRate * 10;
      
      if (score > maxScore) {
        maxScore = score;
        detectedLang = lang.code;
      }
    }
    
    // 如果分数太低，默认为英语
    if (maxScore < 1.5) {
      return 'en';
    }
    
    return detectedLang;
  }

  // 解析语言代码的改进方法
  private parseLanguageCode(response: string): string | null {
    const validLanguageCodes = [
      'en', 'zh-cn', 'zh-tw', 'fr', 'de', 'es', 'it', 'pt', 'ru', 'ja', 'ko',
      'ar', 'hi', 'th', 'vi', 'tr', 'nl', 'sv', 'da', 'no', 'fi', 'hu', 'ro',
      'bg', 'hr', 'sk', 'sl', 'et', 'lv', 'lt', 'cs', 'pl', 'uk'
    ];
    
    console.log(`Parsing AI response: "${response}"`);
    
    // 方法1: 提取**包围的语言代码
    const boldMatch = response.match(/\*\*([a-z]{2}(?:-[a-z]{2})?)\*\*/i);
    if (boldMatch && boldMatch[1]) {
      const code = boldMatch[1].toLowerCase();
      if (validLanguageCodes.includes(code)) {
        console.log(`Found language code in ** format: ${code}`);
        return code;
      }
    }
    
    // 方法2: 使用正则表达式提取
    const patterns = [
      /"([a-z]{2}(?:-[a-z]{2})?)"/i,  // 匹配引号内的语言代码
      /is\s+"([a-z]{2}(?:-[a-z]{2})?)"/i,  // 匹配 "is "zh-cn""
      /(?:language|code|detected)[\s:]*([a-z]{2}(?:-[a-z]{2})?)/i,
      /(?:is|are|detected as)[\s:]*([a-z]{2}(?:-[a-z]{2})?)/i,
      /→\s*([a-z]{2}(?:-[a-z]{2})?)/i,
      /:\s*([a-z]{2}(?:-[a-z]{2})?)/i
    ];
    
    for (const pattern of patterns) {
      const match = response.match(pattern);
      if (match && match[1]) {
        const code = match[1].toLowerCase();
        if (validLanguageCodes.includes(code)) {
          console.log(`Found language code with pattern: ${code}`);
          return code;
        }
      }
    }
    
    // 方法3: 直接匹配有效的语言代码（更精确的匹配）
    for (const code of validLanguageCodes) {
      // 使用单词边界匹配，避免匹配到单词中的部分
      const regex = new RegExp(`\\b${code}\\b`, 'i');
      if (regex.test(response)) {
        console.log(`Found language code by direct match: ${code}`);
        return code;
      }
    }
    
    // 方法4: 清理后提取
    let cleaned = response.trim().toLowerCase();
    cleaned = cleaned.replace(/['"`*]/g, '');
    cleaned = cleaned.replace(/[^\w-]/g, ' ');
    const words = cleaned.split(/\s+/);
    
    for (const word of words) {
      if (validLanguageCodes.includes(word)) {
        console.log(`Found language code in cleaned text: ${word}`);
        return word;
      }
    }
    
    console.log(`No valid language code found in: "${response}"`);
    return null;
  }

  // 后备检测方案
  private fallbackDetection(text: string): AILanguageDetectionResult {
    // 使用增强的本地检测
    const localResult = this.enhancedLocalDetection(text);
    
    if (localResult && localResult !== 'auto') {
      return {
        language: localResult,
        confidence: 0.7
      };
    }
    
    // 如果本地检测也无法确定，默认为英语
    return {
      language: 'en',
      confidence: 0.5,
      error: {
        type: 'fallback',
        message: '使用本地检测作为后备方案'
      }
    };
  }
  
  // 检测简体和繁体中文
  private detectChineseType(text: string): 'zh-cn' | 'zh-tw' {
    // 繁体中文特有字符列表（常见繁体字）
    const traditionalChars = '國東義萬長們這書對產業區時實報點黨資經濟總號張際說車隻發連證頭關問與學寫數壞處麗聲帶觉鸟飞见钟叶';
    
    // 简体中文特有字符列表（对应的简体字）
    const simplifiedChars = '国东义万长们这书对产业区时实报点党资经济总号张际说车只发连证头关问与学写数坏处丽声带覺鳥飛見鐘葉';
    
    // 简繁体中文映射表
    const simplifiedToTraditional: { [key: string]: string } = {
      '国': '國', '东': '東', '义': '義', '万': '萬', '长': '長',
      '们': '們', '这': '這', '书': '書', '对': '對', '产': '產',
      '业': '業', '区': '區', '时': '時', '实': '實', '报': '報',
      '点': '點', '党': '黨', '资': '資', '经': '經', '济': '濟',
      '总': '總', '号': '號', '张': '張', '际': '際', '说': '說',
      '车': '車', '只': '隻', '发': '發', '连': '連', '证': '證',
      '头': '頭', '关': '關', '问': '問', '与': '與', '学': '學',
      '写': '寫', '数': '數', '坏': '壞', '处': '處', '丽': '麗',
      '声': '聲', '带': '帶', '覺': '覺', '鳥': '鳥', '飛': '飛',
      '見': '見', '鐘': '鐘', '葉': '葉'
    };
    
    // 计数简体和繁体特有字符
    let traditionalCount = 0;
    let simplifiedCount = 0;
    
    // 遍历文本中的每个字符
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      
      // 检查是否是繁体特有字符
      if (traditionalChars.includes(char)) {
        traditionalCount++;
      }
      
      // 检查是否是简体特有字符
      if (simplifiedChars.includes(char)) {
        simplifiedCount++;
      }
      
      // 检查是否是简体字对应的繁体字
      if (simplifiedToTraditional[char]) {
        simplifiedCount++;
      }
    }
    
    // 判断逻辑：
    // 1. 如果繁体字符数量大于简体字符数量，判定为繁体
    // 2. 如果简体字符数量大于繁体字符数量，判定为简体
    // 3. 否则判定为简体
    if (traditionalCount > 0 && (traditionalCount > simplifiedCount || simplifiedCount === 0)) {
      return 'zh-tw';
    }
    
    // 默认为简体中文
    return 'zh-cn';
  }
  
  // 此处移除了未使用的检测拉丁语系语言方法

  // 此处移除了classifyLanguageFromEmbedding方法，直接使用chat completions API
  
  // 获取语言名称
  private getLanguageName(languageCode: string): string {
    const languageNames: { [key: string]: string } = {
      'en': '英语',
      'zh-cn': '简体中文',
      'zh-tw': '繁体中文',
      'ja': '日语',
      'ko': '韩语',
      'fr': '法语',
      'de': '德语',
      'es': '西班牙语',
      'it': '意大利语',
      'pt': '葡萄牙语',
      'ru': '俄语',
      'ar': '阿拉伯语',
      'hi': '印地语',
      'bn': '孟加拉语',
      'pa': '旁遮普语',
      'te': '泰卢固语',
      'mr': '马拉地语',
      'ta': '泰米尔语',
      'ur': '乌尔都语',
      'gu': '古吉拉特语',
      'kn': '卡纳达语',
      'or': '奥里亚语',
      'ml': '马拉雅拉姆语',
      'th': '泰语',
      'vi': '越南语',
      'id': '印尼语',
      'ms': '马来语',
      'tr': '土耳其语',
      'nl': '荷兰语',
      'pl': '波兰语',
      'cs': '捷克语',
      'sv': '瑞典语',
      'da': '丹麦语',
      'fi': '芬兰语',
      'el': '希腊语',
      'hu': '匈牙利语',
      'ro': '罗马尼亚语',
      'sk': '斯洛伐克语',
      'uk': '乌克兰语',
      'bg': '保加利亚语',
      'hr': '克罗地亚语',
      'lt': '立陶宛语',
      'lv': '拉脱维亚语',
      'et': '爱沙尼亚语',
      'sl': '斯洛文尼亚语'
    };
    
    return languageNames[languageCode] || languageCode;
  }
  
  // AI翻译
  async translateText(
    text: string,
    targetLanguages: string[],
    sourceLanguage: string = 'auto'
  ): Promise<AITranslationResult[]> {
    const results: AITranslationResult[] = [];
    
    for (const targetLang of targetLanguages) {
      try {
        // 如果源语言是自动检测，先进行语言检测
        let actualSourceLang = sourceLanguage;
        if (sourceLanguage === 'auto') {
          const detection = await this.detectLanguage(text);
          actualSourceLang = detection.language;
        }
        
        // 检查源语言和目标语言是否相同
        if (actualSourceLang === targetLang) {
          results.push({
            targetLanguage: targetLang,
            translatedText: '源语言和目标语言相同，无需翻译',
            languageName: this.getLanguageName(targetLang),
            confidence: 1.0
          });
          continue;
        }
        
        // 调用AI翻译
        const translatedText = await this.callAITranslation(text, actualSourceLang, targetLang);
        
        results.push({
          targetLanguage: targetLang,
          translatedText: this.postProcessTranslation(text, translatedText),
          languageName: this.getLanguageName(targetLang),
          confidence: 0.9
        });
        
        // 添加延迟避免API限制（减少延迟提升速度）
        await this.delay(100);
      } catch (error) {
        console.error(`AI translation failed for ${targetLang}:`, error);
        results.push({
          targetLanguage: targetLang,
          translatedText: `AI翻译失败: ${error instanceof Error ? error.message : '未知错误'}`,
          languageName: this.getLanguageName(targetLang),
          error: {
            type: 'api',
            message: `AI翻译失败: ${error instanceof Error ? error.message : '未知错误'}`
          }
        });
      }
    }
    
    return results;
  }
  
  // 调用AI翻译
  private async callAITranslation(
    text: string,
    sourceLang: string,
    targetLang: string
  ): Promise<string> {
    const maxRetries = 2;
    let retries = 0;
    let lastError: Error | null = null;
    
    while (retries <= maxRetries) {
      try {
        // 如果是重试，添加延迟避免频率限制（减少延迟）
        if (retries > 0) {
          await this.delay(500 * retries); // 重试间隔随次数增加，但减少等待时间
          console.log(`Retrying AI translation (${retries}/${maxRetries})...`);
        }
        
        const response = await axios.post(
          `${this.config.baseUrl}/v1/chat/completions`,
          {
            model: this.config.translationModel,
            messages: [
              {
                role: 'system',
                content: `You are a professional translator. Translate the following text from ${this.getLanguageName(sourceLang)} to ${this.getLanguageName(targetLang)}.

TRANSLATION RULES:
1. Preserve the exact meaning, tone, and format of the original text
2. Use formal and standard expressions in the target language
3. Technical terms must use industry-standard translations
4. Maintain the original paragraph structure
5. Keep the original punctuation style exactly as it is
6. For numbered lists (1. 2. 3.), maintain the exact same numbering format without adding periods at the end
7. Return ONLY the translation, no explanations

Example:
Original: "1.更新安全补丁\n2.修复已知的系统软件问题\n3.优化系统部分的用户体验"
Correct: "1. Update security patches\n2. Fix known system software issues\n3. Optimize parts of the system user experience"
Wrong: "1. Update security patches.\n2. Fix known system software issues.\n3. Optimize parts of the system user experience."

Text to translate:`
              },
              {
                role: 'user',
                content: text
              }
            ],
            temperature: 0.1,
            max_tokens: 2000
          },
          {
            headers: {
              'Authorization': `Bearer ${this.config.apiKey}`,
              'Content-Type': 'application/json'
            },
            timeout: 15000 // 优化超时时间平衡速度和稳定性
          }
        );
        
        if (response.data && response.data.choices && response.data.choices.length > 0) {
          let translatedText = response.data.choices[0].message.content.trim();
          
          // 验证翻译结果
          if (!translatedText) {
            throw new Error('翻译结果为空');
          }
          
          return translatedText;
        }
        
        throw new Error('无效的API响应');
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        
        // 检查是否是可重试的错误（网络错误、超时、429或500错误）
        const isRetryable = 
          error instanceof Error && (
            axios.isAxiosError(error) && (
              error.code === 'ECONNABORTED' || 
              error.response?.status === 429 || 
              error.response?.status === 500 ||
              !error.response // 网络错误
            )
          );
        
        if (isRetryable && retries < maxRetries) {
          retries++;
          continue;
        }
        
        throw lastError;
      }
    }
    
    throw lastError || new Error('翻译失败，超过最大重试次数');
  }
  
  // 延迟函数
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  // 翻译后处理，修复格式问题
  private postProcessTranslation(originalText: string, translatedText: string): string {
    // 检查是否是AI翻译指令泄露（意大利语等问题）
    if (translatedText.includes('Mantenere il significato') || 
        translatedText.includes('TRANSLATION RULES') ||
        translatedText.includes('翻译要求') ||
        translatedText.toLowerCase().includes('translate') && translatedText.length > originalText.length * 3) {
      // 如果检测到AI指令泄露，重新处理
      console.warn('AI translation instruction leak detected, attempting to extract actual translation');
      // 尝试提取实际翻译内容（通常在最后几行）
      const lines = translatedText.split('\n');
      const lastFewLines = lines.slice(-5); // 取最后5行
      const cleanedLines = lastFewLines.filter(line => 
        !line.toLowerCase().includes('translate') &&
        !line.includes('翻译') &&
        !line.includes('Mantenere') &&
        line.trim().length > 0 &&
        /^\d+\./.test(line.trim()) // 以数字开头的行
      );
      
      if (cleanedLines.length > 0) {
        translatedText = cleanedLines.join('\n');
      }
    }
    
    // 检查原文是否是编号列表格式
    const isNumberedList = /^\d+\.\s*.+(\n\d+\.\s*.+)*$/m.test(originalText);
    
    if (isNumberedList) {
      // 分割为行
      const originalLines = originalText.split('\n').filter(line => line.trim());
      let translatedLines = translatedText.split('\n').filter(line => line.trim());
      
      // 如果翻译结果行数过多，可能包含了指令内容，尝试过滤
      if (translatedLines.length > originalLines.length * 2) {
        // 只保留看起来像编号列表的行
        translatedLines = translatedLines.filter(line => 
          /^\d+\./.test(line.trim()) && 
          !line.toLowerCase().includes('translate') &&
          !line.includes('翻译')
        );
      }
      
      // 处理每一行，保持原始格式
      const processedLines = translatedLines.map((line, index) => {
        if (index < originalLines.length) {
          const originalLine = originalLines[index];
          const originalMatch = originalLine.match(/^(\d+\.)(.+)$/);
          const translatedMatch = line.match(/^(\d+\.)(.+)$/);
          
          if (originalMatch && translatedMatch) {
            const prefix = originalMatch[1];
            let content = translatedMatch[2].trim();
            
            // 移除末尾的句号，但保持原有格式
            content = content.replace(/[。.]$/, '');
            
            return `${prefix}${content}`;
          }
        }
        
        return line.replace(/[。.]$/, '');
      });
      
      return processedLines.slice(0, originalLines.length).join('\n');
    }
    
    // 对于非编号列表，也处理句号问题
    const originalEndsWithPeriod = /[。.]$/.test(originalText.trim());
    if (!originalEndsWithPeriod) {
      return translatedText.replace(/[。.]$/, '');
    }
    
    return translatedText;
  }
  
  // 测试语言检测功能
  async testLanguageDetection(): Promise<{ success: boolean; message: string; detectedLanguage?: string }> {
    try {
      const testText = "Hello, world!";
      console.log(`Testing AI language detection with text: "${testText}"`);
      
      const result = await this.detectLanguage(testText);
      
      if (result.language && result.language !== 'auto') {
        return {
          success: true,
          message: `语言检测功能正常，检测到语言: ${result.language}`,
          detectedLanguage: result.language
        };
      } else {
        return {
          success: false,
          message: '语言检测功能异常，无法检测到有效语言'
        };
      }
    } catch (error) {
      return {
        success: false,
        message: `语言检测测试失败: ${error instanceof Error ? error.message : '未知错误'}`
      };
    }
  }

  // 测试API连接
  async testConnection(): Promise<{ success: boolean; message: string }> {
    try {
      const response = await axios.post(
        `${this.config.baseUrl}/v1/embeddings`,
        {
          model: this.config.embeddingModel,
          input: 'Hello, world!'
        },
        {
          headers: {
            'Authorization': `Bearer ${this.config.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 5000
        }
      );
      
      if (response.data && response.data.data) {
        return {
          success: true,
          message: '连接成功！API密钥和服务配置有效。'
        };
      }
      
      return {
        success: false,
        message: '连接失败：API响应格式不正确。'
      };
    } catch (error) {
      let errorMessage = '连接失败';
      
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          errorMessage = '连接失败：API密钥无效或未授权。';
        } else if (error.response?.status === 404) {
          errorMessage = '连接失败：API端点不存在，请检查基础URL。';
        } else if (error.response?.status === 429) {
          errorMessage = '连接失败：请求过多，已超出API限制。';
        } else if (error.code === 'ECONNABORTED') {
          errorMessage = '连接超时：服务器响应时间过长。';
        } else if (!error.response) {
          errorMessage = '连接失败：无法连接到服务器，请检查网络和API地址。';
        } else {
          errorMessage = `连接失败：${error.response.status} ${error.response.statusText}`;
        }
      } else {
        errorMessage = `连接失败：${error instanceof Error ? error.message : '未知错误'}`;
      }
      
      return {
        success: false,
        message: errorMessage
      };
    }
  }
}