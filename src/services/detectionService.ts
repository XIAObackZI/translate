import { translationService } from './translationService';
import { SUPPORTED_LANGUAGES } from './translationService';

// 检测方法类型
export type DetectionMethod = 'ai' | 'bing' | 'auto';

// 检测结果接口
export interface DetectionResult {
  language: string;
  confidence?: number;
  method: DetectionMethod;
  success: boolean;
  error?: string;
}

// 检测服务类
export class DetectionService {
  private static instance: DetectionService;
  private isDetecting: boolean = false;
  private detectionTimeout: NodeJS.Timeout | null = null;

  private constructor() {}

  public static getInstance(): DetectionService {
    if (!DetectionService.instance) {
      DetectionService.instance = new DetectionService();
    }
    return DetectionService.instance;
  }

  // 开始检测
  public async startDetection(
    text: string,
    method: DetectionMethod,
    onResult: (result: DetectionResult) => void,
    onError: (error: string) => void
  ): Promise<void> {
    // 如果正在检测，取消之前的检测
    if (this.isDetecting) {
      this.cancelDetection();
    }

    this.isDetecting = true;

    try {
      let detected: string;
      let usedMethod: DetectionMethod = method;

      // 根据检测方法进行检测
      if (method === 'ai') {
        try {
          detected = await translationService.detectLanguageAI(text);
        } catch (error) {
          // AI检测失败，尝试Bing检测
          try {
            detected = await translationService.detectLanguageBing(text);
            usedMethod = 'bing';
          } catch (bingError) {
            // Bing检测也失败，使用综合检测
            detected = await translationService.detectLanguage(text);
            usedMethod = 'auto';
          }
        }
      } else if (method === 'bing') {
        try {
          detected = await translationService.detectLanguageBing(text);
        } catch (error) {
          // Bing检测失败，尝试AI检测
          try {
            detected = await translationService.detectLanguageAI(text);
            usedMethod = 'ai';
          } catch (aiError) {
            // AI检测也失败，使用综合检测
            detected = await translationService.detectLanguage(text);
            usedMethod = 'auto';
          }
        }
      } else {
        // auto模式：使用综合检测方法
        detected = await translationService.detectLanguage(text);
      }

      const result: DetectionResult = {
        language: detected,
        method: usedMethod,
        success: detected !== 'auto',
        confidence: detected !== 'auto' ? 0.9 : 0
      };

      onResult(result);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '检测失败';
      onError(errorMessage);
    } finally {
      this.isDetecting = false;
    }
  }

  // 取消检测
  public cancelDetection(): void {
    if (this.detectionTimeout) {
      clearTimeout(this.detectionTimeout);
      this.detectionTimeout = null;
    }
    this.isDetecting = false;
  }

  // 获取检测状态
  public getDetectionStatus(): boolean {
    return this.isDetecting;
  }

  // 获取语言显示名称
  public getLanguageDisplayName(languageCode: string): string {
    const language = SUPPORTED_LANGUAGES.find(l => l.code === languageCode);
    if (!language) return languageCode;
    
    // 提取中文名称部分
    const match = language.name.match(/\s([\u4e00-\u9fff]+)$/);
    return match ? match[1] : language.name.split(' ')[0];
  }

  // 验证语言代码
  public isValidLanguageCode(code: string): boolean {
    return SUPPORTED_LANGUAGES.some(lang => lang.code === code);
  }
}

// 导出单例实例
export const detectionService = DetectionService.getInstance();
