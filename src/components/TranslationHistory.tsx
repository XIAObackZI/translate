import React, { useState } from 'react';
import styled from 'styled-components';
import { FaHistory, FaCopy, FaTrash, FaChevronDown, FaChevronUp, FaClock } from 'react-icons/fa';
import toast from 'react-hot-toast';
import type { TranslationResult } from '../services/translationService';

interface HistoryItem {
  id: string;
  text: string;
  results: TranslationResult[];
  timestamp: Date;
}

interface TranslationHistoryProps {
  history: HistoryItem[];
  onClearHistory: () => void;
  onLoadHistoryItem: (item: HistoryItem) => void;
}

const Container = styled.div`
  margin-top: 20px;
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
`;

const Title = styled.h3`
  margin: 0;
  color: #333;
  font-size: 18px;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const ClearButton = styled.button`
  padding: 6px 12px;
  background: #dc3545;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 4px;
  transition: all 0.2s;

  &:hover {
    background: #c82333;
  }
`;

const HistoryList = styled.div`
  max-height: 400px;
  overflow-y: auto;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  background: white;
`;

const HistoryItem = styled.div`
  border-bottom: 1px solid #f0f0f0;
  
  &:last-child {
    border-bottom: none;
  }
`;

const HistoryItemHeader = styled.div`
  padding: 12px 15px;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fafafa;
  transition: background-color 0.2s;

  &:hover {
    background: #f0f0f0;
  }
`;

const HistoryItemContent = styled.div`
  flex: 1;
  min-width: 0;
`;

const HistoryText = styled.div`
  font-size: 14px;
  color: #333;
  margin-bottom: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const HistoryMeta = styled.div`
  font-size: 12px;
  color: #666;
  display: flex;
  align-items: center;
  gap: 10px;
`;

const ExpandButton = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  padding: 4px;
  color: #666;
  transition: color 0.2s;

  &:hover {
    color: #333;
  }
`;

const HistoryDetails = styled.div<{ isExpanded: boolean }>`
  display: ${props => props.isExpanded ? 'block' : 'none'};
  padding: 15px;
  background: white;
  border-top: 1px solid #f0f0f0;
`;

const OriginalText = styled.div`
  background: #f8f9fa;
  padding: 12px;
  border-radius: 6px;
  margin-bottom: 15px;
  border-left: 4px solid #007bff;
`;

const OriginalTextLabel = styled.div`
  font-size: 12px;
  color: #666;
  margin-bottom: 6px;
  font-weight: 600;
`;

const OriginalTextContent = styled.div`
  font-size: 14px;
  color: #333;
  white-space: pre-wrap;
  word-wrap: break-word;
`;

const ResultsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 10px;
`;

const ResultCard = styled.div`
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 6px;
  padding: 10px;
  position: relative;
`;

const ResultHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
`;

const LanguageName = styled.div`
  font-size: 12px;
  font-weight: 600;
  color: #007bff;
`;

const CopyButton = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  padding: 2px;
  color: #666;
  font-size: 12px;
  transition: color 0.2s;

  &:hover {
    color: #007bff;
  }
`;

const ResultText = styled.div`
  font-size: 13px;
  color: #333;
  white-space: pre-wrap;
  word-wrap: break-word;
  line-height: 1.4;
`;

const ErrorText = styled(ResultText)`
  color: #dc3545;
  font-style: italic;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 40px 20px;
  color: #666;
  font-size: 14px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 2px dashed #dee2e6;
`;

const ActionButtons = styled.div`
  display: flex;
  gap: 8px;
  margin-top: 10px;
`;

const ActionButton = styled.button`
  padding: 6px 12px;
  background: #007bff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.2s;

  &:hover {
    background: #0056b3;
  }

  &.secondary {
    background: #6c757d;
    
    &:hover {
      background: #545b62;
    }
  }
`;

export const TranslationHistory: React.FC<TranslationHistoryProps> = ({
  history,
  onClearHistory,
  onLoadHistoryItem
}) => {
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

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
    toast.success('✓ 已加载历史记录', {
      duration: 1500,
      icon: '📥'
    });
  };

  if (history.length === 0) {
    return (
      <Container>
        <Header>
          <Title>
            <FaHistory />
            翻译历史
          </Title>
        </Header>
        <EmptyState>
          <FaHistory size={32} style={{ marginBottom: '10px', opacity: 0.5 }} />
          <div>暂无翻译历史记录</div>
          <div style={{ fontSize: '12px', marginTop: '5px', opacity: 0.7 }}>
            开始翻译后，历史记录将显示在这里
          </div>
        </EmptyState>
      </Container>
    );
  }

  return (
    <Container>
      <Header>
        <Title>
          <FaHistory />
          翻译历史 ({history.length})
        </Title>
        <ClearButton onClick={onClearHistory}>
          <FaTrash />
          清空历史
        </ClearButton>
      </Header>
      
      <HistoryList>
        {history.map((item) => {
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
                      <FaClock size={10} style={{ marginRight: '4px' }} />
                      {formatTimestamp(item.timestamp)}
                    </span>
                    <span>翻译到 {successCount}/{totalCount} 种语言</span>
                  </HistoryMeta>
                </HistoryItemContent>
                <ExpandButton>
                  {isExpanded ? <FaChevronUp /> : <FaChevronDown />}
                </ExpandButton>
              </HistoryItemHeader>
              
              <HistoryDetails isExpanded={isExpanded}>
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
    </Container>
  );
};