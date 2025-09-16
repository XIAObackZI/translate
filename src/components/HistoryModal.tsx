import React, { useState } from 'react';
import styled from 'styled-components';
import { FaTimes, FaCopy, FaTrash, FaClock, FaHistory, FaChevronDown, FaChevronUp } from 'react-icons/fa';
import toast from 'react-hot-toast';
import type { TranslationResult } from '../services/translationService';

interface HistoryItem {
  id: string;
  text: string;
  results: TranslationResult[];
  timestamp: Date;
}

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  history: HistoryItem[];
  onClearHistory: () => void;
  onLoadHistoryItem: (item: HistoryItem) => void;
}

const ModalOverlay = styled.div<{ $isOpen: boolean }>`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: ${props => props.$isOpen ? 'flex' : 'none'};
  align-items: center;
  justify-content: center;
  z-index: 1000;
`;

const ModalContent = styled.div`
  background: white;
  border-radius: 12px;
  padding: 30px;
  max-width: 800px;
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

const HistoryList = styled.div`
  max-height: 400px;
  overflow-y: auto;
`;

const HistoryItem = styled.div<{ $expanded: boolean }>`
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  margin-bottom: 15px;
  overflow: hidden;
  transition: all 0.2s;
  background: ${props => props.$expanded ? '#f8f9fa' : 'white'};

  &:hover {
    border-color: #007bff;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }
`;

const HistoryItemHeader = styled.div`
  padding: 15px;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: white;
`;

const HistoryItemInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

const HistoryItemText = styled.div`
  font-size: 14px;
  color: #333;
  margin-bottom: 5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const HistoryItemMeta = styled.div`
  display: flex;
  align-items: center;
  gap: 15px;
  font-size: 12px;
  color: #666;
`;

const HistoryItemActions = styled.div`
  display: flex;
  gap: 8px;
  align-items: center;
`;

const ActionButton = styled.button<{ $variant?: 'primary' | 'danger' | 'secondary' }>`
  padding: 6px 10px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 4px;
  transition: all 0.2s;

  ${props => {
    switch (props.$variant) {
      case 'primary':
        return `
          background: #007bff;
          color: white;
          &:hover {
            background: #0056b3;
          }
        `;
      case 'danger':
        return `
          background: #dc3545;
          color: white;
          &:hover {
            background: #c82333;
          }
        `;
      default:
        return `
          background: #6c757d;
          color: white;
          &:hover {
            background: #545b62;
          }
        `;
    }
  }}
`;

const ExpandButton = styled.button`
  background: none;
  border: none;
  color: #666;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  transition: all 0.2s;

  &:hover {
    background: #f0f0f0;
    color: #333;
  }
`;

const HistoryItemContent = styled.div<{ $expanded: boolean }>`
  max-height: ${props => props.$expanded ? '500px' : '0'};
  overflow: hidden;
  transition: max-height 0.3s ease;
  background: #f8f9fa;
`;

const HistoryItemDetails = styled.div`
  padding: 15px;
`;

const TranslationResult = styled.div`
  margin-bottom: 15px;
  padding: 10px;
  background: white;
  border-radius: 6px;
  border-left: 3px solid #007bff;
`;

const LanguageName = styled.div`
  font-weight: 600;
  color: #333;
  margin-bottom: 5px;
  font-size: 14px;
`;

const TranslationText = styled.div`
  color: #666;
  font-size: 13px;
  line-height: 1.4;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 40px 20px;
  color: #666;
`;

const EmptyIcon = styled.div`
  font-size: 48px;
  margin-bottom: 15px;
  opacity: 0.5;
`;

const EmptyText = styled.div`
  font-size: 16px;
  margin-bottom: 10px;
`;

const EmptySubtext = styled.div`
  font-size: 14px;
  color: #999;
`;

const ClearAllButton = styled.button<{ disabled?: boolean }>`
  background: ${props => props.disabled ? '#6c757d' : '#dc3545'};
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 6px;
  cursor: ${props => props.disabled ? 'not-allowed' : 'pointer'};
  font-size: 14px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s;
  margin-top: 20px;
  opacity: ${props => props.disabled ? 0.6 : 1};

  &:hover {
    background: ${props => props.disabled ? '#6c757d' : '#c82333'};
    transform: ${props => props.disabled ? 'none' : 'translateY(-1px)'};
  }
`;

export const HistoryModal: React.FC<HistoryModalProps> = ({
  isOpen,
  onClose,
  history,
  onClearHistory,
  onLoadHistoryItem
}) => {
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  const toggleExpanded = (itemId: string) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(itemId)) {
      newExpanded.delete(itemId);
    } else {
      newExpanded.add(itemId);
    }
    setExpandedItems(newExpanded);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast.success('已复制到剪贴板');
    }).catch(() => {
      toast.error('复制失败');
    });
  };

  const formatTimestamp = (timestamp: Date) => {
    const now = new Date();
    const diff = now.getTime() - timestamp.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    if (hours < 24) return `${hours}小时前`;
    if (days < 7) return `${days}天前`;
    return timestamp.toLocaleDateString();
  };

  if (!isOpen) return null;

  return (
    <ModalOverlay $isOpen={isOpen} onClick={onClose}>
      <ModalContent onClick={(e) => e.stopPropagation()}>
        <ModalHeader>
          <ModalTitle>
            <FaHistory />
            翻译历史
          </ModalTitle>
          <CloseButton onClick={onClose}>
            <FaTimes />
          </CloseButton>
        </ModalHeader>

        {history.length === 0 ? (
          <EmptyState>
            <EmptyIcon>📝</EmptyIcon>
            <EmptyText>暂无翻译历史</EmptyText>
            <EmptySubtext>开始翻译后，历史记录将显示在这里</EmptySubtext>
          </EmptyState>
        ) : (
          <>
            <HistoryList>
              {history.map((item) => (
                <HistoryItem key={item.id} $expanded={expandedItems.has(item.id)}>
                  <HistoryItemHeader onClick={() => toggleExpanded(item.id)}>
                    <HistoryItemInfo>
                      <HistoryItemText>{item.text}</HistoryItemText>
                      <HistoryItemMeta>
                        <span>
                          <FaClock style={{ marginRight: '4px' }} />
                          {formatTimestamp(item.timestamp)}
                        </span>
                        <span>{item.results.length} 种语言</span>
                      </HistoryItemMeta>
                    </HistoryItemInfo>
                    <HistoryItemActions>
                      <ActionButton
                        $variant="primary"
                        onClick={(e) => {
                          e.stopPropagation();
                          onLoadHistoryItem(item);
                          onClose();
                        }}
                      >
                        <FaCopy />
                        加载
                      </ActionButton>
                      <ExpandButton>
                        {expandedItems.has(item.id) ? <FaChevronUp /> : <FaChevronDown />}
                      </ExpandButton>
                    </HistoryItemActions>
                  </HistoryItemHeader>
                  <HistoryItemContent $expanded={expandedItems.has(item.id)}>
                    <HistoryItemDetails>
                      {item.results.map((result, index) => (
                        <TranslationResult key={index}>
                          <LanguageName>{result.languageName}</LanguageName>
                          <TranslationText>{result.translatedText}</TranslationText>
                          <ActionButton
                            $variant="secondary"
                            onClick={() => copyToClipboard(result.translatedText)}
                            style={{ marginTop: '8px' }}
                          >
                            <FaCopy />
                            复制
                          </ActionButton>
                        </TranslationResult>
                      ))}
                    </HistoryItemDetails>
                  </HistoryItemContent>
                </HistoryItem>
              ))}
            </HistoryList>

          </>
        )}

        {/* 清除历史按钮 - 始终显示 */}
        <div style={{ display: 'flex', gap: '10px', marginTop: '20px', justifyContent: 'center' }}>
          <ClearAllButton onClick={onClearHistory} disabled={history.length === 0}>
            <FaTrash />
            {history.length === 0 ? '暂无历史' : '清空所有历史'}
          </ClearAllButton>
        </div>
      </ModalContent>
    </ModalOverlay>
  );
};