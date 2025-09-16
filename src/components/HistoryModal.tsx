import React, { useState } from 'react';
import styled from 'styled-components';
import { FaHistory, FaCopy, FaTrash, FaChevronDown, FaChevronUp, FaClock, FaTimes, FaSearch } from 'react-icons/fa';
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
  background-color: rgba(0, 0, 0, 0.5);
  display: ${props => props.$isOpen ? 'flex' : 'none'};
  justify-content: center;
  align-items: center;
  z-index: 1000;
  animation: ${props => props.$isOpen ? 'fadeIn 0.2s ease-out' : 'none'};
  
  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
`;

const ModalContent = styled.div`
  background: white;
  border-radius: 12px;
  width: 90%;
  max-width: 900px;
  max-height: 85vh;
  box-shadow: 0 5px 30px rgba(0, 0, 0, 0.15);
  display: flex;
  flex-direction: column;
  animation: ${props => props.className?.includes('open') ? 'slideIn 0.3s ease-out' : 'none'};
  
  @keyframes slideIn {
    from { transform: translateY(20px); opacity: 0.8; }
    to { transform: translateY(0); opacity: 1; }
  }
`;

const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 25px;
  border-bottom: 1px solid #eee;
`;

const ModalTitle = styled.h2`
  margin: 0;
  font-size: 20px;
  color: #333;
  display: flex;
  align-items: center;
  gap: 10px;
  
  svg {
    color: #007bff;
  }
`;

const CloseButton = styled.button`
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
  color: #666;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  transition: all 0.2s;
  
  &:hover {
    background: #f0f0f0;
    color: #333;
  }
`;

const ModalBody = styled.div`
  padding: 0;
  overflow-y: auto;
  flex: 1;
`;

const ModalFooter = styled.div`
  display: flex;
  justify-content: space-between;
  padding: 15px 25px;
  border-top: 1px solid #eee;
`;

const SearchContainer = styled.div`
  position: relative;
  margin-bottom: 15px;
  padding: 15px 25px 0;
`;

const SearchInput = styled.input`
  width: 100%;
  padding: 10px 15px 10px 40px;
  border: 1px solid #ddd;
  border-radius: 30px;
  font-size: 14px;
  outline: none;
  transition: all 0.2s;
  
  &:focus {
    border-color: #007bff;
    box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.1);
  }
`;

const SearchIcon = styled.div`
  position: absolute;
  left: 40px;
  top: 50%;
  transform: translateY(-50%);
  color: #aaa;
`;

const HistoryList = styled.div`
  border-top: 1px solid #f0f0f0;
`;

const HistoryItem = styled.div`
  border-bottom: 1px solid #f0f0f0;
  
  &:last-child {
    border-bottom: none;
  }
`;

const HistoryItemHeader = styled.div`
  padding: 15px 25px;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: background-color 0.2s;

  &:hover {
    background: #f8f9fa;
  }
`;

const HistoryItemContent = styled.div`
  flex: 1;
  min-width: 0;
`;

const HistoryText = styled.div`
  font-size: 15px;
  color: #333;
  margin-bottom: 6px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const HistoryMeta = styled.div`
  font-size: 13px;
  color: #666;
  display: flex;
  align-items: center;
  gap: 15px;
`;

const ExpandButton = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  padding: 8px;
  color: #666;
  transition: color 0.2s;

  &:hover {
    color: #333;
  }
`;

const HistoryDetails = styled.div<{ $isExpanded: boolean }>`
  display: ${props => props.$isExpanded ? 'block' : 'none'};
  padding: 20px 25px;
  background: #f8f9fa;
  border-top: 1px solid #eee;
`;

const OriginalText = styled.div`
  background: white;
  padding: 15px;
  border-radius: 8px;
  margin-bottom: 20px;
  border-left: 4px solid #007bff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
`;

const OriginalTextLabel = styled.div`
  font-size: 13px;
  color: #666;
  margin-bottom: 8px;
  font-weight: 600;
`;

const OriginalTextContent = styled.div`
  font-size: 15px;
  color: #333;
  white-space: pre-wrap;
  word-wrap: break-word;
  line-height: 1.5;
`;

const ResultsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 15px;
`;

const ResultCard = styled.div`
  background: white;
  border-radius: 8px;
  padding: 15px;
  position: relative;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
`;

const ResultHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
`;

const LanguageName = styled.div`
  font-size: 13px;
  font-weight: 600;
  color: #007bff;
`;

const CopyButton = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  padding: 5px;
  color: #666;
  font-size: 14px;
  transition: color 0.2s;

  &:hover {
    color: #007bff;
  }
`;

const ResultText = styled.div`
  font-size: 14px;
  color: #333;
  white-space: pre-wrap;
  word-wrap: break-word;
  line-height: 1.5;
`;

const ErrorText = styled(ResultText)`
  color: #dc3545;
  font-style: italic;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 60px 20px;
  color: #666;
  font-size: 15px;
`;

const ActionButtons = styled.div`
  display: flex;
  gap: 10px;
  margin-top: 15px;
`;

const ActionButton = styled.button`
  padding: 8px 16px;
  background: #007bff;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 6px;

  &:hover {
    background: #0056b3;
  }

  &.secondary {
    background: #6c757d;
    
    &:hover {
      background: #545b62;
    }
  }
  
  &.danger {
    background: #dc3545;
    
    &:hover {
      background: #c82333;
    }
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
  const [searchQuery, setSearchQuery] = useState('');

  const formatTimestamp = (timestamp: Date) => {
    const now = new Date();
    const diff = now.getTime() - timestamp.getTime();
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    if (hours < 24) return `${hours}小时前`;
    if (days < 7) return `${days}天前`;
    
    return timestamp.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const toggleExpanded = (id: string) => {
    setExpandedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const handleCopyText = async (text: string, language: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`✓ 已复制 ${language} 翻译结果`, {
        duration: 1500,
        icon: '📋'
      });
    } catch (error) {
      toast.error('复制失败，请手动选中复制', {
        duration: 2000,
        icon: '❌'
      });
    }
  };

  const handleLoadItem = (item: HistoryItem) => {
    onLoadHistoryItem(item);
    onClose();
    toast.success('✓ 已加载历史记录', {
      duration: 1500,
      icon: '📥'
    });
  };

  const handleClearHistory = () => {
    if (window.confirm('确定要清空所有翻译历史记录吗？此操作不可恢复。')) {
      onClearHistory();
      toast.success('✓ 已清空翻译历史', {
        duration: 1500,
        icon: '🗑️'
      });
    }
  };

  // 过滤历史记录
  const filteredHistory = searchQuery.trim() 
    ? history.filter(item => 
        item.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.results.some(r => 
          r.translatedText.toLowerCase().includes(searchQuery.toLowerCase()) ||
          r.languageName.toLowerCase().includes(searchQuery.toLowerCase())
        )
      )
    : history;

  return (
    <ModalOverlay $isOpen={isOpen} onClick={onClose}>
      <ModalContent 
        onClick={e => e.stopPropagation()}
        className={isOpen ? 'open' : ''}
      >
        <ModalHeader>
          <ModalTitle>
            <FaHistory />
            翻译历史记录 ({history.length})
          </ModalTitle>
          <CloseButton onClick={onClose}>
            <FaTimes />
          </CloseButton>
        </ModalHeader>
        
        <SearchContainer>
          <SearchInput
            type="text"
            placeholder="搜索历史记录..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
          <SearchIcon>
            <FaSearch />
          </SearchIcon>
        </SearchContainer>
        
        <ModalBody>
          {filteredHistory.length === 0 && (
            <EmptyState>
              {searchQuery.trim() 
                ? <>
                    <FaSearch size={32} style={{ marginBottom: '15px', opacity: 0.5 }} />
                    <div>没有找到匹配的历史记录</div>
                  </>
                : <>
                    <FaHistory size={32} style={{ marginBottom: '15px', opacity: 0.5 }} />
                    <div>暂无翻译历史记录</div>
                    <div style={{ fontSize: '13px', marginTop: '8px', opacity: 0.7 }}>
                      开始翻译后，历史记录将显示在这里
                    </div>
                  </>
              }
            </EmptyState>
          )}
          
          <HistoryList>
            {filteredHistory.map((item) => {
              const isExpanded = expandedItems.has(item.id);
              const successCount = item.results.filter(r => !r.error).length;
              const totalCount = item.results.length;
              
              return (
                <HistoryItem key={item.id}>
                  <HistoryItemHeader onClick={() => toggleExpanded(item.id)}>
                    <HistoryItemContent>
                      <HistoryText>{item.text}</HistoryText>
                      <HistoryMeta>
                        <span>
                          <FaClock size={11} style={{ marginRight: '5px', opacity: 0.7 }} />
                          {formatTimestamp(item.timestamp)}
                        </span>
                        <span>翻译到 {successCount}/{totalCount} 种语言</span>
                      </HistoryMeta>
                    </HistoryItemContent>
                    <ExpandButton>
                      {isExpanded ? <FaChevronUp /> : <FaChevronDown />}
                    </ExpandButton>
                  </HistoryItemHeader>
                  
                  <HistoryDetails $isExpanded={isExpanded}>
                    <OriginalText>
                      <OriginalTextLabel>原文</OriginalTextLabel>
                      <OriginalTextContent>{item.text}</OriginalTextContent>
                    </OriginalText>
                    
                    <ResultsGrid>
                      {item.results.map((result) => (
                        <ResultCard key={result.targetLanguage}>
                          <ResultHeader>
                            <LanguageName>{result.languageName}</LanguageName>
                            {!result.error && (
                              <CopyButton
                                onClick={() => handleCopyText(result.translatedText, result.languageName)}
                              >
                                <FaCopy />
                              </CopyButton>
                            )}
                          </ResultHeader>
                          {result.error ? (
                            <ErrorText>翻译失败: {result.error.message}</ErrorText>
                          ) : (
                            <ResultText>{result.translatedText}</ResultText>
                          )}
                        </ResultCard>
                      ))}
                    </ResultsGrid>
                    
                    <ActionButtons>
                      <ActionButton onClick={() => handleLoadItem(item)}>
                        重新加载此翻译
                      </ActionButton>
                      <ActionButton 
                        className="secondary"
                        onClick={() => handleCopyText(item.text, '原文')}
                      >
                        复制原文
                      </ActionButton>
                    </ActionButtons>
                  </HistoryDetails>
                </HistoryItem>
              );
            })}
          </HistoryList>
        </ModalBody>
        
        <ModalFooter>
          <div style={{ fontSize: '13px', color: '#666' }}>
            保存了最近 {history.length} 条翻译历史
          </div>
          <ActionButton 
            className="danger"
            onClick={handleClearHistory}
          >
            <FaTrash size={12} />
            清空历史记录
          </ActionButton>
        </ModalFooter>
      </ModalContent>
    </ModalOverlay>
  );
};

