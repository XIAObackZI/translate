import React from 'react';
import styled from 'styled-components';
import { FaTimes, FaCog, FaRobot, FaSearch, FaBolt, FaCheck } from 'react-icons/fa';
import { TranslationMethodSelector } from './TranslationMethodSelector';

interface ConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  translationMethod: 'google' | 'proxy' | 'ai' | 'bing';
  onTranslationMethodChange: (method: 'google' | 'proxy' | 'ai' | 'bing') => void;
  detectionMethod: 'ai' | 'bing' | 'auto';
  onDetectionMethodChange: (method: 'ai' | 'bing' | 'auto') => void;
  showDetectionPrompt: boolean;
  onShowDetectionPromptChange: (show: boolean) => void;
  showGoogleWarning: boolean;
  onShowGoogleWarningChange: (show: boolean) => void;
}

const ModalOverlay = styled.div<{ $isOpen: boolean }>`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: ${props => props.$isOpen ? 'flex' : 'none'};
  align-items: center;
  justify-content: center;
  z-index: 1000;
`;

const ModalContent = styled.div`
  background: white;
  border-radius: 12px;
  padding: 30px;
  max-width: 700px;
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

const InfoBox = styled.div`
  background: #e3f2fd;
  border: 1px solid #bbdefb;
  border-radius: 8px;
  padding: 15px;
  margin-bottom: 25px;
  color: #1565c0;
  font-size: 14px;
  line-height: 1.5;
`;

const Section = styled.div`
  margin-bottom: 30px;
`;

const SectionTitle = styled.h3`
  margin: 0 0 15px 0;
  font-size: 18px;
  color: #333;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const OptionCard = styled.div<{ $selected: boolean }>`
  padding: 15px;
  border: 2px solid ${props => props.$selected ? '#007bff' : '#e0e0e0'};
  border-radius: 8px;
  margin-bottom: 10px;
  cursor: pointer;
  transition: all 0.2s;
  background: ${props => props.$selected ? '#f8f9ff' : 'white'};

  &:hover {
    border-color: ${props => props.$selected ? '#007bff' : '#ccc'};
    transform: translateY(-1px);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }
`;

const OptionHeader = styled.div`
  display: flex;
  align-items: center;
  margin-bottom: 8px;
`;

const RadioInput = styled.input`
  margin-right: 12px;
  transform: scale(1.2);
`;

const OptionTitle = styled.div`
  font-weight: 600;
  font-size: 16px;
  color: #333;
  flex: 1;
`;

const OptionIcon = styled.div<{ $color: string }>`
  color: ${props => props.$color};
  font-size: 18px;
  margin-left: 10px;
`;

const OptionDescription = styled.div`
  font-size: 14px;
  color: #666;
  margin-left: 24px;
  line-height: 1.4;
`;

const OptionStatus = styled.div<{ $status: 'recommended' | 'new' | 'default' }>`
  font-size: 10px;
  padding: 3px 8px;
  border-radius: 4px;
  font-weight: 600;
  text-transform: uppercase;
  margin-left: 10px;

  ${props => {
    switch (props.$status) {
      case 'recommended':
        return `
          background: #28a745;
          color: white;
        `;
      case 'new':
        return `
          background: #007bff;
          color: white;
        `;
      case 'default':
        return `
          background: #6c757d;
          color: white;
        `;
      default:
        return '';
    }
  }}
`;

const CheckboxOption = styled.div`
  display: flex;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f0f0f0;

  &:last-child {
    border-bottom: none;
  }
`;

const CheckboxInput = styled.input`
  margin-right: 12px;
  transform: scale(1.2);
`;

const CheckboxLabel = styled.label`
  font-size: 14px;
  color: #333;
  cursor: pointer;
  flex: 1;
`;

const CheckboxDescription = styled.div`
  font-size: 12px;
  color: #666;
  margin-top: 4px;
`;

const ButtonGroup = styled.div`
  display: flex;
  gap: 15px;
  margin-top: 30px;
  justify-content: flex-end;
`;

const Button = styled.button<{ $variant?: 'primary' | 'secondary' }>`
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

  ${props => props.$variant === 'primary' ? `
    background: #007bff;
    color: white;
    &:hover {
      background: #0056b3;
      transform: translateY(-1px);
    }
  ` : `
    background: #6c757d;
    color: white;
    &:hover {
      background: #545b62;
    }
  `}
`;

const TranslationMethodSection = styled.div`
  margin-bottom: 20px;
`;

const MethodSelectorContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 15px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
`;

const MethodLabel = styled.div`
  font-weight: 600;
  color: #333;
  min-width: 100px;
`;

export const ConfigModal: React.FC<ConfigModalProps> = ({
  isOpen,
  onClose,
  translationMethod,
  onTranslationMethodChange,
  detectionMethod,
  onDetectionMethodChange,
  showDetectionPrompt,
  onShowDetectionPromptChange,
  showGoogleWarning,
  onShowGoogleWarningChange
}) => {
  const detectionOptions = [
    {
      value: 'ai' as const,
      label: 'AI检测',
      description: '使用AI模型进行智能语言检测，准确度高',
      icon: FaRobot,
      color: '#007bff',
      status: 'default' as const
    },
    {
      value: 'bing' as const,
      label: 'Bing检测',
      description: '使用Bing翻译API进行语言检测，速度快',
      icon: FaSearch,
      color: '#0078d4',
      status: 'new' as const
    },
    {
      value: 'auto' as const,
      label: '自动检测',
      description: '优先使用AI检测，失败时使用本地检测',
      icon: FaBolt,
      color: '#28a745',
      status: 'recommended' as const
    }
  ];

  if (!isOpen) return null;

  return (
    <ModalOverlay $isOpen={isOpen} onClick={onClose}>
      <ModalContent onClick={(e) => e.stopPropagation()}>
        <ModalHeader>
          <ModalTitle>
            <FaCog />
            配置设置
          </ModalTitle>
          <CloseButton onClick={onClose}>
            <FaTimes />
          </CloseButton>
        </ModalHeader>

        <InfoBox>
          <strong>💡 说明：</strong><br />
          配置翻译服务和语言检测方式，以获得最佳的翻译体验。所有设置会自动保存。
        </InfoBox>

        <Section>
          <SectionTitle>
            <FaCog />
            翻译服务
          </SectionTitle>
          <TranslationMethodSection>
            <MethodSelectorContainer>
              <MethodLabel>翻译方法:</MethodLabel>
              <TranslationMethodSelector
                currentMethod={translationMethod}
                onMethodChange={onTranslationMethodChange}
              />
            </MethodSelectorContainer>
          </TranslationMethodSection>
        </Section>

        <Section>
          <SectionTitle>
            <FaRobot />
            语言检测方式
          </SectionTitle>
          {detectionOptions.map((option) => (
            <OptionCard
              key={option.value}
              $selected={detectionMethod === option.value}
              onClick={() => onDetectionMethodChange(option.value)}
            >
              <OptionHeader>
                <RadioInput
                  type="radio"
                  checked={detectionMethod === option.value}
                  onChange={() => {}}
                />
                <OptionTitle>{option.label}</OptionTitle>
                <OptionIcon $color={option.color}>
                  <option.icon />
                </OptionIcon>
                <OptionStatus $status={option.status}>
                  {option.status === 'recommended' ? '推荐' : 
                   option.status === 'new' ? '新增' : '默认'}
                </OptionStatus>
              </OptionHeader>
              <OptionDescription>{option.description}</OptionDescription>
            </OptionCard>
          ))}
        </Section>

        <Section>
          <SectionTitle>
            <FaCheck />
            提示设置
          </SectionTitle>
          <CheckboxOption>
            <CheckboxInput
              type="checkbox"
              checked={showDetectionPrompt}
              onChange={(e) => onShowDetectionPromptChange(e.target.checked)}
            />
            <CheckboxLabel>
              显示语言检测提示
              <CheckboxDescription>
                检测到语言后弹出确认提示
              </CheckboxDescription>
            </CheckboxLabel>
          </CheckboxOption>
          <CheckboxOption>
            <CheckboxInput
              type="checkbox"
              checked={showGoogleWarning}
              onChange={(e) => onShowGoogleWarningChange(e.target.checked)}
            />
            <CheckboxLabel>
              显示谷歌翻译警告
              <CheckboxDescription>
                使用谷歌翻译时显示标点符号问题警告
              </CheckboxDescription>
            </CheckboxLabel>
          </CheckboxOption>
        </Section>

        <ButtonGroup>
          <Button onClick={onClose}>
            关闭
          </Button>
        </ButtonGroup>
      </ModalContent>
    </ModalOverlay>
  );
};
