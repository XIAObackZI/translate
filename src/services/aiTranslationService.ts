import axios from 'axios';

export interface AITranslationConfig {
  apiKey: string;
  embeddingModel: string;
  translationModel: string;
  baseUrl?: string;
}

export interface AITranslationResult {
  targetLanguage: string;
  translatedText: string;
  languageName: string;
  confidence?: number;
  error?: {
    type: 'network' | 'api' | 'config' | 'unknown';
    message: string;
  };
}

export interface AILanguageDetectionResult {
  language: string;
  confidence: number;
  error?: {
    type: 'network' | 'api' | 'config' | 'unknown';
    message: string;
  };
}

class AITranslationService {
  private config: AITranslationConfig;
  private defaultConfig: AITranslationConfig = {
    apiKey: 'sk-eocbxqvkwhykgatibqwplhnzozbgoxmxpzbttfvrccylpxxa',
    embeddingModel: 'netease-youdao/bce-embedding-base_v1',
    translationModel: 'tencent/Hunyuan-MT-7B',
    baseUrl: 'https://api.siliconflow.cn'
  };

  constructor(config?: Partial<AITranslationConfig>) {
    this.config = { ...this.defaultConfig, ...config };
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
      const response = await axios.post(
        `${this.config.baseUrl}/v1/embeddings`,
        {
          model: this.config.embeddingModel,
          input: text
        },
        {
          headers: {
            'Authorization': `Bearer ${this.config.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 8000
        }
      );

      if (response.data && response.data.data && response.data.data.length > 0) {
        // 使用嵌入向量进行语言检测
        const embedding = response.data.data[0].embedding;
        const detectedLanguage = await this.classifyLanguageFromEmbedding(embedding, text);
        
        return {
          language: detectedLanguage,
          confidence: 0.85 // AI检测的置信度较高
        };
      }

      throw new Error('No embedding data received');
    } catch (error) {
      console.error('AI language detection failed:', error);
      return {
        language: 'en',
        confidence: 0.5,
        error: {
          type: 'api',
          message: `AI语言检测失败: ${error instanceof Error ? error.message : '未知错误'}`
        }
      };
    }
  }

  // 检测简体和繁体中文
  private detectChineseType(text: string): 'zh-cn' | 'zh-tw' {
    // 繁体中文特有字符列表（常见繁体字）
    const traditionalChars = '國東義萬長們這書對產業區時實報點黨資經濟總號張際說車隻發連證頭關問與學寫數壞處麗聲帶觉鸟飞见钟叶';
    
    // 简体中文特有字符列表（对应的简体字）
    const simplifiedChars = '国东义万长们这书对产业区时实报点党资经济总号张际说车只发连证头关问与学写数坏处丽声带觉鸟飞见钟叶';
    
    // 计数器
    let traditionalCount = 0;
    let simplifiedCount = 0;
    
    // 遍历文本中的每个字符
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      
      // 检查是否是简体中文特有字符
      const simplifiedIndex = simplifiedChars.indexOf(char);
      if (simplifiedIndex >= 0) {
        simplifiedCount++;
        // 确保不会重复计算
        continue;
      }
      
      // 检查是否是繁体中文特有字符
      const traditionalIndex = traditionalChars.indexOf(char);
      if (traditionalIndex >= 0) {
        traditionalCount++;
      }
    }
    
    // 使用更严格的判断逻辑
    // 1. 如果繁体字符数量大于简体字符数量，判定为繁体
    // 2. 如果繁体字符数量大于0且简体字符数量为0，判定为繁体
    // 3. 否则判定为简体
    if (traditionalCount > 0 && (traditionalCount > simplifiedCount || simplifiedCount === 0)) {
      return 'zh-tw';
    }
    
    // 默认为简体中文
    return 'zh-cn';
  }

  // 从嵌入向量分类语言
  private async classifyLanguageFromEmbedding(_embedding: number[], text: string): Promise<string> {
    // 简化的语言分类逻辑
    // 在实际应用中，这里应该使用训练好的语言分类模型
    
    // 基于文本特征进行语言检测
    if (/[\u4e00-\u9fff]/.test(text)) {
      return this.detectChineseType(text);
    }
    if (/[\u3040-\u309f\u30a0-\u30ff]/.test(text)) return 'ja';
    if (/[\uac00-\ud7af]/.test(text)) return 'ko';
    if (/[\u0600-\u06ff]/.test(text)) return 'ar';
    if (/[\u0400-\u04ff]/.test(text)) return 'ru';
    if (/[\u0e00-\u0e7f]/.test(text)) return 'th';
    if (/[\u0900-\u097f]/.test(text)) return 'hi';
    
    // 拉丁文字检测
    if (/[a-zA-Z]/.test(text)) {
      const lowerText = text.toLowerCase();
      
      // 英文特征词汇
      const englishWords = ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'hello', 'world'];
      const frenchWords = ['le', 'la', 'les', 'de', 'du', 'des', 'et', 'est', 'que', 'pour', 'avec', 'bonjour'];
      const germanWords = ['der', 'die', 'das', 'und', 'ist', 'nicht', 'mit', 'von', 'zu', 'auf', 'hallo'];
      const spanishWords = ['el', 'la', 'los', 'las', 'de', 'del', 'y', 'es', 'que', 'para', 'hola'];
      const italianWords = ['il', 'la', 'lo', 'gli', 'le', 'di', 'del', 'e', 'è', 'che', 'ciao'];
      const portugueseWords = ['o', 'a', 'os', 'as', 'de', 'do', 'da', 'e', 'é', 'que', 'olá'];
      
      let maxScore = 0;
      let detectedLang = 'en';
      
      const languages = [
        { code: 'en', words: englishWords },
        { code: 'fr', words: frenchWords },
        { code: 'de', words: germanWords },
        { code: 'es', words: spanishWords },
        { code: 'it', words: italianWords },
        { code: 'pt', words: portugueseWords }
      ];
      
      for (const lang of languages) {
        let score = 0;
        for (const word of lang.words) {
          if (lowerText.includes(word)) {
            score += 1;
          }
        }
        if (score > maxScore) {
          maxScore = score;
          detectedLang = lang.code;
        }
      }
      
      return detectedLang;
    }
    
    return 'en'; // 默认英文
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

        // 调用AI翻译API
        const translatedText = await this.callAITranslation(text, actualSourceLang, targetLang);
        
        results.push({
          targetLanguage: targetLang,
          translatedText,
          languageName: this.getLanguageName(targetLang),
          confidence: 0.9 // AI翻译的置信度较高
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

  // 调用AI翻译API
  private async callAITranslation(text: string, sourceLang: string, targetLang: string): Promise<string> {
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
            max_tokens: 2000,
            temperature: 0.1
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
          
          // 验证翻译结果不为空
          if (translatedText.length === 0) {
            throw new Error('翻译结果为空');
          }
          
          // 处理编号列表格式问题
          translatedText = this.postProcessTranslation(text, translatedText);
          
          return translatedText;
        }

        throw new Error('未收到有效的翻译结果');
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        
        if (axios.isAxiosError(error)) {
          // 处理特定错误
          if (error.response?.status === 401) {
            throw new Error('API密钥无效或已过期');
          } else if (error.response?.status === 429) {
            // 频率限制错误，尝试重试
            retries++;
            continue;
          } else if (error.response?.status === 500) {
            // 服务器错误，尝试重试
            retries++;
            continue;
          } else if (error.code === 'ECONNABORTED') {
            // 连接超时，尝试重试
            retries++;
            continue;
          }
        }
        
        // 如果还有重试次数，继续重试
        if (retries < maxRetries) {
          retries++;
          continue;
        }
        
        // 重试次数用完，抛出最后一个错误
        throw lastError;
      }
    }

    // 这行代码正常情况下不会执行，但TypeScript需要返回值
    throw lastError || new Error('翻译失败');
  }

  // 获取语言名称
  private getLanguageName(langCode: string): string {
    const languageNames: { [key: string]: string } = {
      'zh-cn': 'Chinese (Simplified) 简体中文',
      'zh-tw': 'Chinese (Traditional) 繁体中文',
      'en': 'English 英语',
      'ja': 'Japanese 日语',
      'ko': 'Korean 韩语',
      'fr': 'French 法语',
      'de': 'German 德语',
      'es': 'Spanish 西班牙语',
      'it': 'Italian 意大利语',
      'pt': 'Portuguese 葡萄牙语',
      'ru': 'Russian 俄语',
      'ar': 'Arabic 阿拉伯语',
      'hi': 'Hindi 印地语',
      'th': 'Thai 泰语',
      'vi': 'Vietnamese 越南语',
      'tr': 'Turkish 土耳其语',
      'pl': 'Polish 波兰语',
      'nl': 'Dutch 荷兰语',
      'sv': 'Swedish 瑞典语',
      'da': 'Danish 丹麦语',
      'no': 'Norwegian 挪威语',
      'fi': 'Finnish 芬兰语',
      'cs': 'Czech 捷克语',
      'sk': 'Slovak 斯洛伐克语',
      'hu': 'Hungarian 匈牙利语',
      'ro': 'Romanian 罗马尼亚语',
      'bg': 'Bulgarian 保加利亚语',
      'hr': 'Croatian 克罗地亚语',
      'sl': 'Slovenian 斯洛文尼亚语',
      'et': 'Estonian 爱沙尼亚语',
      'lv': 'Latvian 拉脱维亚语',
      'lt': 'Lithuanian 立陶宛语',
      'mt': 'Maltese 马耳他语',
      'ga': 'Irish 爱尔兰语',
      'uk': 'Ukrainian 乌克兰语'
    };
    
    return languageNames[langCode] || langCode;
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

  // 测试API连接
  async testConnection(): Promise<{ success: boolean; message: string }> {
    try {
      const response = await axios.post(
        `${this.config.baseUrl}/v1/embeddings`,
        {
          model: this.config.embeddingModel,
          input: 'test'
        },
        {
          headers: {
            'Authorization': `Bearer ${this.config.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 5000
        }
      );

      if (response.status === 200) {
        return { success: true, message: 'AI服务连接成功' };
      } else {
        return { success: false, message: `连接失败: HTTP ${response.status}` };
      }
    } catch (error) {
      return { 
        success: false, 
        message: `连接失败: ${error instanceof Error ? error.message : '未知错误'}` 
      };
    }
  }
}

export const aiTranslationService = new AITranslationService();
