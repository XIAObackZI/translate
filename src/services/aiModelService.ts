// AI模型配置接口
export interface AIModelConfig {
  id: string;
  name: string;
  type: 'free' | 'custom';
  description: string;
  translationModel?: string;
  embeddingModel?: string;
  baseUrl?: string;
  requiresApiKey?: boolean;
}

// 免费模型配置
export const FREE_MODELS: AIModelConfig[] = [
  {
    id: 'hunyuan-mt',
    name: '腾讯混元翻译',
    type: 'free',
    description: '腾讯混元大模型，专业翻译能力',
    translationModel: 'tencent/Hunyuan-MT-7B',
    embeddingModel: 'netease-youdao/bce-embedding-base_v1',
    baseUrl: 'https://api.siliconflow.cn',
    requiresApiKey: false
  },
  {
    id: 'glm-thinking',
    name: 'GLM思维模型',
    type: 'free',
    description: '清华GLM思维模型，深度理解能力',
    translationModel: 'THUDM/GLM-4.1V-9B-Thinking',
    embeddingModel: 'netease-youdao/bce-embedding-base_v1',
    baseUrl: 'https://api.siliconflow.cn',
    requiresApiKey: false
  },
  {
    id: 'qwen-instruct',
    name: '通义千问指令',
    type: 'free',
    description: '阿里通义千问指令模型，多语言支持',
    translationModel: 'Qwen/Qwen2.5-7B-Instruct',
    embeddingModel: 'netease-youdao/bce-embedding-base_v1',
    baseUrl: 'https://api.siliconflow.cn',
    requiresApiKey: false
  }
];

// AI模型服务类
export class AIModelService {
  private static instance: AIModelService;
  private currentModel: AIModelConfig;
  private customModels: AIModelConfig[] = [];

  private constructor() {
    // 从localStorage加载当前模型
    const savedModelId = localStorage.getItem('ai-current-model');
    if (savedModelId) {
      const model = this.getModelById(savedModelId);
      this.currentModel = model || FREE_MODELS[0];
    } else {
      this.currentModel = FREE_MODELS[0];
    }

    // 从localStorage加载自定义模型
    const savedCustomModels = localStorage.getItem('ai-custom-models');
    if (savedCustomModels) {
      try {
        this.customModels = JSON.parse(savedCustomModels);
      } catch (error) {
        console.error('Failed to load custom models:', error);
        this.customModels = [];
      }
    }
  }

  public static getInstance(): AIModelService {
    if (!AIModelService.instance) {
      AIModelService.instance = new AIModelService();
    }
    return AIModelService.instance;
  }

  // 获取所有可用模型
  public getAllModels(): AIModelConfig[] {
    return [...FREE_MODELS, ...this.customModels];
  }

  // 获取免费模型
  public getFreeModels(): AIModelConfig[] {
    return FREE_MODELS;
  }

  // 获取自定义模型
  public getCustomModels(): AIModelConfig[] {
    return this.customModels;
  }

  // 根据ID获取模型
  public getModelById(id: string): AIModelConfig | null {
    const allModels = this.getAllModels();
    return allModels.find(model => model.id === id) || null;
  }

  // 获取当前模型
  public getCurrentModel(): AIModelConfig {
    return this.currentModel;
  }

  // 设置当前模型
  public setCurrentModel(modelId: string): boolean {
    const model = this.getModelById(modelId);
    if (model) {
      this.currentModel = model;
      localStorage.setItem('ai-current-model', modelId);
      return true;
    }
    return false;
  }

  // 添加自定义模型
  public addCustomModel(model: Omit<AIModelConfig, 'id' | 'type'>): string {
    const id = `custom-${Date.now()}`;
    const customModel: AIModelConfig = {
      ...model,
      id,
      type: 'custom',
      requiresApiKey: true
    };
    
    this.customModels.push(customModel);
    this.saveCustomModels();
    return id;
  }

  // 删除自定义模型
  public removeCustomModel(modelId: string): boolean {
    const index = this.customModels.findIndex(model => model.id === modelId);
    if (index !== -1) {
      this.customModels.splice(index, 1);
      this.saveCustomModels();
      
      // 如果删除的是当前模型，切换到默认模型
      if (this.currentModel.id === modelId) {
        this.setCurrentModel(FREE_MODELS[0].id);
      }
      return true;
    }
    return false;
  }

  // 更新自定义模型
  public updateCustomModel(modelId: string, updates: Partial<AIModelConfig>): boolean {
    const index = this.customModels.findIndex(model => model.id === modelId);
    if (index !== -1) {
      this.customModels[index] = { ...this.customModels[index], ...updates };
      this.saveCustomModels();
      return true;
    }
    return false;
  }

  // 获取模型配置（用于AI翻译服务）
  public getModelConfig(): {
    apiKey: string;
    translationModel: string;
    embeddingModel: string;
    baseUrl: string;
  } {
    const model = this.currentModel;
    
    // 对于免费模型，使用默认API密钥
    if (model.type === 'free') {
      return {
        apiKey: 'sk-eocbxqvkwhykgatibqwplhnzozbgoxmxpzbttfvrccylpxxa', // 默认免费密钥
        translationModel: model.translationModel || 'tencent/Hunyuan-MT-7B',
        embeddingModel: model.embeddingModel || 'netease-youdao/bce-embedding-base_v1',
        baseUrl: model.baseUrl || 'https://api.siliconflow.cn'
      };
    }
    
    // 对于自定义模型，从localStorage获取用户配置
    const customConfig = localStorage.getItem(`ai-custom-config-${model.id}`);
    if (customConfig) {
      try {
        const config = JSON.parse(customConfig);
        return {
          apiKey: config.apiKey || '',
          translationModel: model.translationModel || config.translationModel || '',
          embeddingModel: model.embeddingModel || config.embeddingModel || '',
          baseUrl: model.baseUrl || config.baseUrl || ''
        };
      } catch (error) {
        console.error('Failed to load custom model config:', error);
      }
    }
    
    // 返回默认配置
    return {
      apiKey: '',
      translationModel: model.translationModel || '',
      embeddingModel: model.embeddingModel || '',
      baseUrl: model.baseUrl || ''
    };
  }

  // 保存自定义模型配置
  public saveCustomModelConfig(modelId: string, config: {
    apiKey: string;
    translationModel?: string;
    embeddingModel?: string;
    baseUrl?: string;
  }): void {
    localStorage.setItem(`ai-custom-config-${modelId}`, JSON.stringify(config));
  }

  // 保存自定义模型列表
  private saveCustomModels(): void {
    localStorage.setItem('ai-custom-models', JSON.stringify(this.customModels));
  }

  // 验证模型配置
  public validateModelConfig(model: AIModelConfig): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (!model.name.trim()) {
      errors.push('模型名称不能为空');
    }
    
    if (model.type === 'custom') {
      if (!model.translationModel?.trim()) {
        errors.push('翻译模型名称不能为空');
      }
      if (!model.baseUrl?.trim()) {
        errors.push('API地址不能为空');
      }
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }
}

// 导出单例实例
export const aiModelService = AIModelService.getInstance();
