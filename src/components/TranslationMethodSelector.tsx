import React, { useState } from 'react';
import styled from 'styled-components';
import { FaChevronDown, FaGoogle, FaServer, FaRobot, FaSearch } from 'react-icons/fa';

interface TranslationMethodSelectorProps {
  currentMethod: 'google' | 'proxy' | 'ai' | 'bing';
  onMethodChange: (method: 'google' | 'proxy' | 'ai' | 'bing') => void;
}

const SelectorContainer = styled.div`
  position: relative;
  display: inline-block;
`;

const SelectorButton = styled.button`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: white;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 600;
  color: #333;
  transition: all 0.2s;
  min-width: 160px;
  justify-content: space-between;

  &:hover {
    border-color: #007bff;
    background: #f8f9ff;
  }

  &:focus {
    outline: none;
    border-color: #007bff;
    box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.1);
  }
`;

const Dropdown = styled.div<{ $isOpen: boolean }>`
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: white;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  overflow: hidden;
  display: ${props => props.$isOpen ? 'block' : 'none'};
  margin-top: 4px;
`;

const DropdownItem = styled.button<{ $isSelected: boolean }>`
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: ${props => props.$isSelected ? '#f8f9ff' : 'white'};
  border: none;
  cursor: pointer;
  font-size: 14px;
  color: #333;
  transition: all 0.2s;
  text-align: left;

  &:hover {
    background: #f8f9ff;
  }

  &:first-child {
    border-top-left-radius: 6px;
    border-top-right-radius: 6px;
  }

  &:last-child {
    border-bottom-left-radius: 6px;
    border-bottom-right-radius: 6px;
  }
`;

const MethodIcon = styled.div<{ $color: string }>`
  color: ${props => props.$color};
  font-size: 16px;
  display: flex;
  align-items: center;
`;

const MethodInfo = styled.div`
  flex: 1;
`;

const MethodName = styled.div`
  font-weight: 600;
  margin-bottom: 2px;
`;

const MethodDescription = styled.div`
  font-size: 12px;
  color: #666;
`;

const MethodStatus = styled.div<{ $status: 'recommended' | 'new' | 'default' }>`
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 600;
  text-transform: uppercase;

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

const methods = [
  {
    id: 'proxy' as const,
    name: '备用服务',
    description: '无需代理，标点符号处理更准确',
    icon: FaServer,
    color: '#28a745',
    status: 'recommended' as const
  },
  {
    id: 'bing' as const,
    name: 'Bing翻译',
    description: 'MyMemory翻译服务，免费稳定',
    icon: FaSearch,
    color: '#0078d4',
    status: 'new' as const
  },
  {
    id: 'ai' as const,
    name: 'AI翻译',
    description: '硅基流动API，智能翻译',
    icon: FaRobot,
    color: '#007bff',
    status: 'default' as const
  },
  {
    id: 'google' as const,
    name: '谷歌直连',
    description: 'Google Translate直连',
    icon: FaGoogle,
    color: '#4285f4',
    status: 'default' as const
  }
];

export const TranslationMethodSelector: React.FC<TranslationMethodSelectorProps> = ({
  currentMethod,
  onMethodChange
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const currentMethodInfo = methods.find(m => m.id === currentMethod);

  const handleMethodSelect = (method: typeof methods[0]['id']) => {
    onMethodChange(method);
    setIsOpen(false);
  };

  return (
    <SelectorContainer>
      <SelectorButton onClick={() => setIsOpen(!isOpen)}>
        <MethodIcon $color={currentMethodInfo?.color || '#333'}>
          {currentMethodInfo?.icon && <currentMethodInfo.icon />}
        </MethodIcon>
        <MethodInfo>
          <MethodName>{currentMethodInfo?.name}</MethodName>
          <MethodDescription>{currentMethodInfo?.description}</MethodDescription>
        </MethodInfo>
        <FaChevronDown style={{ 
          transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
          transition: 'transform 0.2s'
        }} />
      </SelectorButton>

      <Dropdown $isOpen={isOpen}>
        {methods.map((method) => (
          <DropdownItem
            key={method.id}
            $isSelected={currentMethod === method.id}
            onClick={() => handleMethodSelect(method.id)}
          >
            <MethodIcon $color={method.color}>
              <method.icon />
            </MethodIcon>
            <MethodInfo>
              <MethodName>{method.name}</MethodName>
              <MethodDescription>{method.description}</MethodDescription>
            </MethodInfo>
            <MethodStatus $status={method.status}>
              {method.status === 'recommended' ? '推荐' : 
               method.status === 'new' ? '新增' : '默认'}
            </MethodStatus>
          </DropdownItem>
        ))}
      </Dropdown>
    </SelectorContainer>
  );
};
