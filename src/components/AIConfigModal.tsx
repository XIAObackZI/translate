import React from 'react';
import styled from 'styled-components';
import { FaTimes, FaSave, FaPlug, FaCog, FaDatabase, FaRobot } from 'react-icons/fa';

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
  onTestConnection
}) => {
  // 固定使用指定的两个模型
  const embeddingModel = 'netease-youdao/bce-embedding-base_v1';
  const translationModel = 'tencent/Hunyuan-MT-7B';

  // 在组件加载时自动设置固定的模型
  React.useEffect(() => {
    onConfigChange('embeddingModel', embeddingModel);
    onConfigChange('translationModel', translationModel);
  }, [onConfigChange, embeddingModel, translationModel]);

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

        <InfoBox>
          <strong>🤖 AI翻译服务说明：</strong><br />
          使用SiliconFlow API提供高质量的AI翻译服务，支持智能语言检测和上下文理解。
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
            placeholder="请输入您的SiliconFlow API密钥"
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
          <strong>📝 固定使用的模型：</strong><br />
          <div style={{ marginTop: '10px' }}>
            <div><strong>嵌入模型（语言检测）：</strong> {embeddingModel}</div>
            <div><strong>翻译模型：</strong> {translationModel}</div>
          </div>
        </InfoBox>


        <ButtonGroup>
          <Button className="secondary" onClick={onClose}>
            取消
          </Button>
          <Button className="success" onClick={onTestConnection}>
            <FaPlug />
            测试连接
          </Button>
          <Button className="primary" onClick={onSave}>
            <FaSave />
            保存配置
          </Button>
        </ButtonGroup>
      </ModalContent>
    </ModalOverlay>
  );
};
