import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { FaTimes, FaSave, FaPlug, FaCog, FaDatabase, FaRobot, FaPlus, FaTrash } from 'react-icons/fa';
import { aiModelService, type AIModelConfig } from '../services/aiModelService';
import { notificationService } from '../services/notificationService';

interface AIConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: {
    apiKey: string;
    embeddingModel: string;
    translationModel: string;
    baseUrl: string;
  };
  onConfigChange: (field: string, value: string) => void;
  onSave: () => void;
  onTestConnection: () => void;
  onModelChange?: (model: AIModelConfig) => void;
}

const ModalOverlay = styled.div<{ isOpen: boolean }>`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: ${props => props.isOpen ? 'flex' : 'none'};
  align-items: center;
  justify-content: center;
  z-index: 1000;
`;

const ModalContent = styled.div`
  background: white;
  border-radius: 12px;
  padding: 30px;
  max-width: 600px;
  width: 90%;
  max-height: 80vh;
  overflow-y: auto;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
`;

const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 25px;
  padding-bottom: 15px;
  border-bottom: 2px solid #e9ecef;
`;

const ModalTitle = styled.h2`
  margin: 0;
  color: #333;
  font-size: 24px;
  display: flex;
  align-items: center;
  gap: 10px;
`;

const CloseButton = styled.button`
  background: none;
  border: none;
  font-size: 24px;
  color: #666;
  cursor: pointer;
  padding: 5px;
  border-radius: 50%;
  transition: all 0.2s;

  &:hover {
    background: #f0f0f0;
    color: #333;
  }
`;

const FormGroup = styled.div`
  margin-bottom: 20px;
`;

const Label = styled.label`
  display: block;
  margin-bottom: 8px;
  font-weight: 600;
  color: #333;
  font-size: 14px;
`;

const Input = styled.input`
  width: 100%;
  padding: 12px 15px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  transition: border-color 0.3s;
  box-sizing: border-box;

  &:focus {
    outline: none;
    border-color: #007bff;
  }

  &[type="password"] {
    font-family: monospace;
  }
`;

// 已不再使用Select组件，但保留样式供将来参考
/* const Select = styled.select`
  width: 100%;
  padding: 12px 15px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  transition: border-color 0.3s;
  box-sizing: border-box;
  background: white;

  &:focus {
    outline: none;
    border-color: #007bff;
  }
`; */

const ButtonGroup = styled.div`
  display: flex;
  gap: 15px;
  margin-top: 30px;
  justify-content: flex-end;
`;

const Button = styled.button`
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.3s;

  &.primary {
    background: #007bff;
    color: white;

    &:hover {
      background: #0056b3;
      transform: translateY(-1px);
    }
  }

  &.secondary {
    background: #6c757d;
    color: white;

    &:hover {
      background: #545b62;
    }
  }

  &.success {
    background: #28a745;
    color: white;

    &:hover {
      background: #1e7e34;
    }
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    transform: none;
  }
`;

const InfoBox = styled.div`
  background: #e3f2fd;
  border: 1px solid #bbdefb;
  border-radius: 8px;
  padding: 15px;
  margin-bottom: 20px;
  color: #1565c0;
  font-size: 14px;
  line-height: 1.5;
`;

const TabContainer = styled.div`
  display: flex;
  border-bottom: 2px solid #e0e0e0;
  margin-bottom: 20px;
`;

const Tab = styled.button<{ active: boolean }>`
  padding: 12px 20px;
  border: none;
  background: none;
  cursor: pointer;
  font-size: 14px;
  font-weight: 600;
  color: ${props => props.active ? '#007bff' : '#666'};
  border-bottom: 2px solid ${props => props.active ? '#007bff' : 'transparent'};
  transition: all 0.2s;

  &:hover {
    color: #007bff;
    background: #f8f9fa;
  }
`;

const ModelGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 15px;
  margin-bottom: 20px;
`;

const ModelCard = styled.div<{ selected: boolean }>`
  padding: 15px;
  border: 2px solid ${props => props.selected ? '#007bff' : '#e0e0e0'};
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  background: ${props => props.selected ? '#f8f9ff' : 'white'};

  &:hover {
    border-color: ${props => props.selected ? '#007bff' : '#ccc'};
    transform: translateY(-1px);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }
`;

const ModelHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
`;

const ModelName = styled.h4`
  margin: 0;
  font-size: 16px;
  color: #333;
`;

const ModelType = styled.span<{ type: 'free' | 'custom' }>`
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 600;
  background: ${props => props.type === 'free' ? '#10b981' : '#6b7280'};
  color: white;
`;

const ModelDescription = styled.p`
  margin: 8px 0;
  color: #666;
  font-size: 12px;
  line-height: 1.4;
`;

const ModelDetails = styled.div`
  font-size: 11px;
  color: #888;
  margin-top: 8px;
`;

const AddCustomButton = styled.button`
  width: 100%;
  padding: 15px;
  border: 2px dashed #ccc;
  border-radius: 8px;
  background: white;
  cursor: pointer;
  transition: all 0.2s;
  font-size: 14px;
  color: #666;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;

  &:hover {
    border-color: #007bff;
    color: #007bff;
    background: #f8f9ff;
  }
`;

const CustomModelForm = styled.div`
  background: #f8f9fa;
  padding: 20px;
  border-radius: 8px;
  margin-top: 15px;
`;

const FormRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
  margin-bottom: 15px;

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`;

const DeleteButton = styled.button`
  background: #dc3545;
  color: white;
  border: none;
  padding: 4px 8px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 4px;

  &:hover {
    background: #c82333;
  }
`;

// 已不再使用ModelOptions和ModelOption组件，但保留样式供将来参考
/* const ModelOptions = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
  margin-top: 10px;
`;

const ModelOption = styled.div`
  padding: 10px;
  border: 2px solid #e0e0e0;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  text-align: center;
  font-size: 12px;

  &:hover {
    border-color: #007bff;
    background: #f8f9fa;
  }

  &.selected {
    border-color: #007bff;
    background: #e3f2fd;
  }
`; */

export const AIConfigModal: React.FC<AIConfigModalProps> = ({
  isOpen,
  onClose,
  config,
  onConfigChange,
  onSave,
  onTestConnection,
  onModelChange
}) => {
  const [activeTab, setActiveTab] = useState<'config' | 'models'>('config');
  const [models, setModels] = useState<AIModelConfig[]>([]);
  const [currentModel, setCurrentModel] = useState<AIModelConfig | null>(null);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customModel, setCustomModel] = useState({
    name: '',
    description: '',
    translationModel: '',
    embeddingModel: '',
    baseUrl: '',
    apiKey: ''
  });

  // 加载模型列表
  useEffect(() => {
    if (isOpen) {
      const allModels = aiModelService.getAllModels();
      const current = aiModelService.getCurrentModel();
      setModels(allModels);
      setCurrentModel(current);
    }
  }, [isOpen]);

  // 处理模型选择
  const handleModelSelect = (model: AIModelConfig) => {
    setCurrentModel(model);
    aiModelService.setCurrentModel(model.id);
    
    // 更新配置
    const modelConfig = aiModelService.getModelConfig();
    onConfigChange('apiKey', modelConfig.apiKey);
    onConfigChange('baseUrl', modelConfig.baseUrl);
    onConfigChange('translationModel', modelConfig.translationModel);
    onConfigChange('embeddingModel', modelConfig.embeddingModel);
    
    if (onModelChange) {
      onModelChange(model);
    }
    
    notificationService.show(`已切换到: ${model.name}`, 'success', {
      duration: 2000,
      icon: '🤖'
    });
  };

  // 添加自定义模型
  const handleAddCustomModel = () => {
    if (!customModel.name || !customModel.translationModel || !customModel.baseUrl) {
      notificationService.show('请填写必填字段', 'error');
      return;
    }

    const modelId = aiModelService.addCustomModel({
      name: customModel.name,
      description: customModel.description,
      translationModel: customModel.translationModel,
      embeddingModel: customModel.embeddingModel,
      baseUrl: customModel.baseUrl
    });

    // 保存API密钥
    if (customModel.apiKey) {
      aiModelService.saveCustomModelConfig(modelId, {
        apiKey: customModel.apiKey,
        translationModel: customModel.translationModel,
        embeddingModel: customModel.embeddingModel,
        baseUrl: customModel.baseUrl
      });
    }

    // 刷新模型列表
    const allModels = aiModelService.getAllModels();
    setModels(allModels);
    setShowCustomForm(false);
    setCustomModel({
      name: '',
      description: '',
      translationModel: '',
      embeddingModel: '',
      baseUrl: '',
      apiKey: ''
    });

    notificationService.show('自定义模型已添加', 'success', {
      duration: 2000,
      icon: '✅'
    });
  };

  // 删除自定义模型
  const handleDeleteModel = (modelId: string) => {
    if (aiModelService.removeCustomModel(modelId)) {
      const allModels = aiModelService.getAllModels();
      setModels(allModels);
      
      // 如果删除的是当前模型，切换到默认模型
      if (currentModel?.id === modelId) {
        const defaultModel = aiModelService.getFreeModels()[0];
        handleModelSelect(defaultModel);
      }
      
      notificationService.show('模型已删除', 'success', {
        duration: 2000,
        icon: '🗑️'
      });
    }
  };

  if (!isOpen) return null;

  return (
    <ModalOverlay isOpen={isOpen} onClick={onClose}>
      <ModalContent onClick={(e) => e.stopPropagation()}>
        <ModalHeader>
          <ModalTitle>
            <FaRobot />
            AI翻译配置
          </ModalTitle>
          <CloseButton onClick={onClose}>
            <FaTimes />
          </CloseButton>
        </ModalHeader>

        <TabContainer>
          <Tab 
            active={activeTab === 'config'} 
            onClick={() => setActiveTab('config')}
          >
            <FaCog style={{ marginRight: '8px' }} />
            基础配置
          </Tab>
          <Tab 
            active={activeTab === 'models'} 
            onClick={() => setActiveTab('models')}
          >
            <FaRobot style={{ marginRight: '8px' }} />
            模型选择
          </Tab>
        </TabContainer>

        {activeTab === 'config' && (
          <>
        <InfoBox>
          <strong>🤖 AI翻译服务说明：</strong><br />
              使用硅基流动API提供高质量的AI翻译服务，支持智能语言检测和上下文理解。
          配置您的API密钥和模型参数以获得最佳翻译体验。
        </InfoBox>

        <FormGroup>
          <Label>
            <FaCog style={{ marginRight: '8px' }} />
            API密钥
          </Label>
          <Input
            type="password"
            value={config.apiKey}
            onChange={(e) => onConfigChange('apiKey', e.target.value)}
                placeholder="请输入您的API密钥"
          />
        </FormGroup>

        <FormGroup>
          <Label>
            <FaDatabase style={{ marginRight: '8px' }} />
            服务地址
          </Label>
          <Input
            type="text"
            value={config.baseUrl}
            onChange={(e) => onConfigChange('baseUrl', e.target.value)}
            placeholder="https://api.siliconflow.cn"
          />
        </FormGroup>

        <InfoBox>
              <strong>📝 当前模型配置：</strong><br />
          <div style={{ marginTop: '10px' }}>
                <div><strong>当前模型：</strong> {currentModel?.name || '未选择'}</div>
                <div><strong>翻译模型：</strong> {config.translationModel}</div>
                <div><strong>嵌入模型：</strong> {config.embeddingModel}</div>
          </div>
        </InfoBox>
          </>
        )}

        {activeTab === 'models' && (
          <>
            <InfoBox>
              <strong>🤖 模型选择：</strong><br />
              选择适合您需求的AI模型。免费模型无需API密钥，自定义模型需要您提供API密钥。
            </InfoBox>

            <ModelGrid>
              {models.map((model) => (
                <ModelCard
                  key={model.id}
                  selected={currentModel?.id === model.id}
                  onClick={() => handleModelSelect(model)}
                >
                  <ModelHeader>
                    <ModelName>{model.name}</ModelName>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <ModelType type={model.type}>
                        {model.type === 'free' ? '免费' : '自定义'}
                      </ModelType>
                      {model.type === 'custom' && (
                        <DeleteButton onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteModel(model.id);
                        }}>
                          <FaTrash />
                        </DeleteButton>
                      )}
                    </div>
                  </ModelHeader>
                  <ModelDescription>{model.description}</ModelDescription>
                  <ModelDetails>
                    <div>翻译模型: {model.translationModel}</div>
                    {model.embeddingModel && (
                      <div>嵌入模型: {model.embeddingModel}</div>
                    )}
                    <div>API地址: {model.baseUrl}</div>
                  </ModelDetails>
                </ModelCard>
              ))}
            </ModelGrid>

            <AddCustomButton onClick={() => setShowCustomForm(!showCustomForm)}>
              <FaPlus />
              {showCustomForm ? '取消添加' : '添加自定义模型'}
            </AddCustomButton>

            {showCustomForm && (
              <CustomModelForm>
                <h4>添加自定义模型</h4>
                <FormRow>
                  <FormGroup>
                    <Label>模型名称 *</Label>
                    <Input
                      value={customModel.name}
                      onChange={(e) => setCustomModel({...customModel, name: e.target.value})}
                      placeholder="例如: GPT-4"
                    />
                  </FormGroup>
                  <FormGroup>
                    <Label>模型描述</Label>
                    <Input
                      value={customModel.description}
                      onChange={(e) => setCustomModel({...customModel, description: e.target.value})}
                      placeholder="模型功能描述"
                    />
                  </FormGroup>
                </FormRow>
                <FormRow>
                  <FormGroup>
                    <Label>翻译模型名称 *</Label>
                    <Input
                      value={customModel.translationModel}
                      onChange={(e) => setCustomModel({...customModel, translationModel: e.target.value})}
                      placeholder="例如: gpt-4"
                    />
                  </FormGroup>
                  <FormGroup>
                    <Label>嵌入模型名称</Label>
                    <Input
                      value={customModel.embeddingModel}
                      onChange={(e) => setCustomModel({...customModel, embeddingModel: e.target.value})}
                      placeholder="例如: text-embedding-ada-002"
                    />
                  </FormGroup>
                </FormRow>
                <FormRow>
                  <FormGroup>
                    <Label>API地址 *</Label>
                    <Input
                      value={customModel.baseUrl}
                      onChange={(e) => setCustomModel({...customModel, baseUrl: e.target.value})}
                      placeholder="例如: https://api.openai.com"
                    />
                  </FormGroup>
                  <FormGroup>
                    <Label>API密钥</Label>
                    <Input
                      type="password"
                      value={customModel.apiKey}
                      onChange={(e) => setCustomModel({...customModel, apiKey: e.target.value})}
                      placeholder="您的API密钥"
                    />
                  </FormGroup>
                </FormRow>
                <ButtonGroup>
                  <Button className="secondary" onClick={() => setShowCustomForm(false)}>
                    取消
                  </Button>
                  <Button className="primary" onClick={handleAddCustomModel}>
                    添加
                  </Button>
                </ButtonGroup>
              </CustomModelForm>
            )}
          </>
        )}

        <ButtonGroup>
          <Button className="secondary" onClick={onClose}>
            取消
          </Button>
          {activeTab === 'config' && (
          <Button className="success" onClick={onTestConnection}>
            <FaPlug />
            测试连接
          </Button>
          )}
          <Button className="primary" onClick={onSave}>
            <FaSave />
            保存配置
          </Button>
        </ButtonGroup>
      </ModalContent>
    </ModalOverlay>
  );
};
