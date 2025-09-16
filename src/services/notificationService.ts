import toast from 'react-hot-toast';

// 通知类型定义
export type NotificationType = 'success' | 'error' | 'warning' | 'info' | 'loading';

// 通知配置接口
export interface NotificationConfig {
  duration?: number;
  icon?: string;
  style?: React.CSSProperties;
  id?: string;
}

// 通知服务类
export class NotificationService {
  private static instance: NotificationService;
  private activeToasts: Map<string, string> = new Map();

  private constructor() {}

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  // 显示通知
  public show(
    message: string, 
    type: NotificationType = 'info', 
    config: NotificationConfig = {}
  ): string {
    const { duration = 3000, icon, style, id } = config;
    
    const defaultStyle: React.CSSProperties = {
      background: '#363636',
      color: '#fff',
      borderRadius: '12px',
      fontSize: '14px',
      maxWidth: '400px',
      padding: '12px 16px',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
      border: '1px solid rgba(255, 255, 255, 0.1)',
      ...style
    };

    const toastConfig = {
      duration,
      icon,
      style: defaultStyle,
      id
    };

    let toastId: string;

    switch (type) {
      case 'success':
        toastId = toast.success(message, toastConfig);
        break;
      case 'error':
        toastId = toast.error(message, toastConfig);
        break;
      case 'warning':
        toastId = toast(message, { ...toastConfig, icon: '⚠️' });
        break;
      case 'loading':
        toastId = toast.loading(message, { ...toastConfig, duration: 0 });
        break;
      default:
        toastId = toast(message, toastConfig);
    }

    if (id) {
      this.activeToasts.set(id, toastId);
    }

    return toastId;
  }

  // 更新通知
  public update(
    id: string, 
    message: string, 
    type: NotificationType = 'info', 
    config: NotificationConfig = {}
  ): void {
    const toastId = this.activeToasts.get(id);
    if (toastId) {
      this.show(message, type, { ...config, id: toastId });
    }
  }

  // 移除通知
  public remove(id: string): void {
    const toastId = this.activeToasts.get(id);
    if (toastId) {
      toast.dismiss(toastId);
      this.activeToasts.delete(id);
    }
  }

  // 清除所有通知
  public clear(): void {
    toast.dismiss();
    this.activeToasts.clear();
  }

  // 检测相关通知
  public showDetectionStart(): string {
    return this.show('🔍 正在检测语言...', 'loading', {
      duration: 0,
      style: {
        background: '#3b82f6',
        color: '#fff',
        fontSize: '14px',
        fontWeight: '500'
      }
    });
  }

  public showDetectionSuccess(languageName: string): void {
    this.show(`✓ 检测完成\n检测到: ${languageName}`, 'success', {
      duration: 2000,
      icon: '🎯',
      style: {
        background: '#10b981',
        color: '#fff',
        fontSize: '14px',
        fontWeight: '500'
      }
    });
  }

  public showDetectionError(reason: string = '无法识别语言'): void {
    this.show(`❌ 检测失败\n${reason}`, 'error', {
      duration: 2000,
      icon: '⚠️',
      style: {
        background: '#ef4444',
        color: '#fff',
        fontSize: '14px'
      }
    });
  }

  public showDetectionFeedback(accepted: boolean, languageName?: string): void {
    if (accepted) {
      this.show(`✓ 语言检测确认\n检测到: ${languageName}`, 'success', {
        duration: 3000,
        icon: '🔍',
        style: {
          background: '#10b981',
          color: '#fff',
          fontSize: '14px',
          fontWeight: '500'
        }
      });
    } else {
      this.show('检测结果已忽略\n您可以手动选择源语言', 'info', {
        duration: 3000,
        icon: 'ℹ️',
        style: {
          background: '#6b7280',
          color: '#fff',
          fontSize: '14px'
        }
      });
    }
  }

  // 翻译相关通知
  public showTranslationSuccess(successCount: number): void {
    this.show(`🎉 翻译完成！\n成功翻译到 ${successCount} 种语言`, 'success', {
      duration: 3000,
      icon: '🎉',
      style: {
        background: '#10b981',
        color: '#fff',
        fontSize: '14px',
        fontWeight: '500'
      }
    });
  }

  public showTranslationPartial(successCount: number, failCount: number): void {
    this.show(`⚠️ 部分翻译完成\n成功: ${successCount} 个，失败: ${failCount} 个`, 'warning', {
      duration: 4000,
      icon: '⚠️',
      style: {
        background: '#f59e0b',
        color: '#fff',
        fontSize: '14px'
      }
    });
  }

  // 配置相关通知
  public showDetectionMethodChange(method: string): void {
    const methodNames = {
      'ai': 'AI检测',
      'bing': 'Bing检测', 
      'auto': '自动检测'
    };
    
    const methodIcons = {
      'ai': '🤖',
      'bing': '🔍',
      'auto': '⚡'
    };

    this.show(`检测方式已切换\n当前: ${methodNames[method as keyof typeof methodNames]}`, 'success', {
      duration: 2000,
      icon: methodIcons[method as keyof typeof methodIcons],
      style: {
        background: '#3b82f6',
        color: '#fff',
        fontSize: '14px',
        fontWeight: '500'
      }
    });
  }

  public showGoogleWarning(): void {
    this.show('⚠️ 重要提示\n谷歌直连翻译英文符号 "." 会异常处理为 "。"\n建议优先使用备用翻译服务', 'warning', {
      duration: 6000,
      icon: '📝',
      style: {
        maxWidth: '400px',
        fontSize: '14px'
      }
    });
  }
}

// 导出单例实例
export const notificationService = NotificationService.getInstance();
