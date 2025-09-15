import React, { useState, useEffect, useRef } from 'react';
import styled from 'styled-components';
import { SUPPORTED_LANGUAGES, POPULAR_LANGUAGES } from '../services/translationService';
import type { Language } from '../services/translationService';
import { FaSearch, FaChevronUp } from 'react-icons/fa';

interface LanguageSelectorProps {
  selectedLanguages: string[];
  onLanguageToggle: (languageCode: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  showPopularOnly?: boolean;
  onToggleView?: () => void;
  getSelectedLanguagesText?: () => string;
}

const Container = styled.div`
  margin-bottom: 20px;
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  flex-wrap: wrap;
  gap: 15px;
`;

const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 15px;
  flex: 1;
`;

const HeaderRight = styled.div`
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
`;

const SearchContainer = styled.div`
  position: relative;
  flex: 1;
  max-width: 300px;
  transition: all 0.3s ease;
  overflow: hidden;
`;

const SearchInput = styled.input`
  width: 100%;
  padding: 8px 15px 8px 35px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  transition: all 0.3s;
  box-sizing: border-box;

  &:focus {
    border-color: #2196f3;
    outline: none;
    box-shadow: 0 0 0 2px rgba(33, 150, 243, 0.2);
  }
`;

const SearchIcon = styled.div`
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  color: #666;
  font-size: 14px;
`;

const ExpandButton = styled.button<{ isExpanded: boolean }>`
  background: none;
  border: none;
  color: #666;
  cursor: pointer;
  padding: 5px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.3s;
  transform: ${props => props.isExpanded ? 'rotate(180deg)' : 'rotate(0deg)'};
  
  &:hover {
    background: #f0f0f0;
    color: #333;
  }
`;

const Title = styled.h3`
  margin: 0;
  color: #333;
  font-size: 18px;
`;


const ActionButton = styled.button`
  padding: 6px 12px;
  border: 1px solid #ddd;
  background: #f5f5f5;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.2s;

  &:hover {
    background: #e9e9e9;
    border-color: #ccc;
  }

  &.primary {
    background: #007bff;
    color: white;
    border-color: #007bff;

    &:hover {
      background: #0056b3;
      border-color: #004085;
    }
  }
`;

const LanguageGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 10px;
  max-height: 300px;
  overflow-y: auto;
  border: 1px solid #eee;
  border-radius: 8px;
  padding: 15px;
  background: #fafafa;
  
  /* 隐藏滚动条但保持滚动功能 */
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE and Edge */
  
  &::-webkit-scrollbar {
    display: none; /* Chrome, Safari, Opera */
  }
`;

const LanguageItem = styled.label`
  display: flex;
  align-items: center;
  padding: 8px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  background: white;
  border: 1px solid #e0e0e0;

  &:hover {
    background: #f0f8ff;
    border-color: #007bff;
  }

  &.selected {
    background: #e3f2fd;
    border-color: #2196f3;
    color: #1976d2;
  }
`;

const Checkbox = styled.input`
  margin-right: 10px;
  cursor: pointer;
`;

const LanguageInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const LanguageName = styled.span`
  font-weight: 500;
  font-size: 14px;
`;

const NativeName = styled.span`
  font-size: 12px;
  color: #666;
`;

const SelectedCount = styled.div`
  margin-top: 10px;
  padding: 8px 12px;
  background: #e8f5e8;
  border-radius: 4px;
  color: #2e7d2e;
  font-size: 14px;
  text-align: center;
`;

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  selectedLanguages,
  onLanguageToggle,
  onSelectAll,
  onClearAll,
  showPopularOnly = false,
  onToggleView,
  getSelectedLanguagesText
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredLanguages, setFilteredLanguages] = useState<Language[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const [searchWidth, setSearchWidth] = useState('0px');
  const containerRef = useRef<HTMLDivElement>(null);
  
    
  // 当搜索查询或显示模式变化时，更新过滤后的语言列表
  useEffect(() => {
    const currentBaseLanguages = showPopularOnly
      ? SUPPORTED_LANGUAGES.filter(lang => POPULAR_LANGUAGES.includes(lang.code))
      : SUPPORTED_LANGUAGES;

    if (!searchQuery.trim()) {
      setFilteredLanguages(currentBaseLanguages);
      return;
    }
    
    const query = searchQuery.toLowerCase();
    const filtered = currentBaseLanguages.filter(lang => 
      lang.name.toLowerCase().includes(query) || 
      lang.nativeName.toLowerCase().includes(query) || 
      lang.code.toLowerCase().includes(query)
    );
    
    setFilteredLanguages(filtered);
  }, [searchQuery, showPopularOnly]);
  
  // 控制搜索框展开/收缩
  const toggleSearchExpand = () => {
    setIsExpanded(!isExpanded);
    setSearchWidth(isExpanded ? '0px' : '200px');
    if (!isExpanded) {
      // 如果展开，聚焦搜索框
      setTimeout(() => {
        const searchInput = document.getElementById('language-search-input');
        if (searchInput) searchInput.focus();
      }, 300);
    } else {
      // 如果收缩，清空搜索
      setSearchQuery('');
    }
  };

  // 关闭搜索框
  const closeSearch = () => {
    setIsExpanded(false);
    setSearchWidth('0px');
    setSearchQuery('');
  };

  // 点击外部关闭搜索框
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        if (isExpanded) {
          closeSearch();
        }
      }
    };

    if (isExpanded) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isExpanded]);

  const handleSelectAll = () => {
    if (showPopularOnly) {
      // 选择所有常用语言
      POPULAR_LANGUAGES.forEach(langCode => {
        if (!selectedLanguages.includes(langCode)) {
          onLanguageToggle(langCode);
        }
      });
    } else {
      onSelectAll();
    }
  };

  return (
    <Container ref={containerRef}>
      <Header>
        <HeaderLeft>
          <Title>选择目标语言</Title>
        </HeaderLeft>
        
        <HeaderRight>
          <SearchContainer style={{ width: isExpanded ? searchWidth : '0px', opacity: isExpanded ? 1 : 0 }}>
            <SearchIcon>
              <FaSearch />
            </SearchIcon>
            <SearchInput
              id="language-search-input"
              type="text"
              placeholder="搜索语言..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ width: isExpanded ? '100%' : '0px' }}
            />
          </SearchContainer>
          <ExpandButton isExpanded={isExpanded} onClick={toggleSearchExpand}>
            {isExpanded ? <FaChevronUp /> : <FaSearch />}
          </ExpandButton>
          <ActionButton onClick={handleSelectAll}>
            选择{showPopularOnly ? '常用' : '全部'}
          </ActionButton>
          <ActionButton onClick={onClearAll}>清空选择</ActionButton>
          {onToggleView && (
            <ActionButton 
              className="primary" 
              onClick={onToggleView}
            >
              {showPopularOnly ? '显示全部语言' : '只看常用语言'}
            </ActionButton>
          )}
        </HeaderRight>
      </Header>

      <LanguageGrid>
        {filteredLanguages.length > 0 ? (
          filteredLanguages.map((language: Language) => (
            <LanguageItem
              key={language.code}
              className={selectedLanguages.includes(language.code) ? 'selected' : ''}
            >
              <Checkbox
                type="checkbox"
                checked={selectedLanguages.includes(language.code)}
                onChange={() => onLanguageToggle(language.code)}
              />
              <LanguageInfo>
                <LanguageName>{language.name}</LanguageName>
                <NativeName>{language.nativeName}</NativeName>
              </LanguageInfo>
            </LanguageItem>
          ))
        ) : (
          <div style={{ gridColumn: '1 / -1', padding: '20px', textAlign: 'center', color: '#666' }}>
            没有找到匹配的语言
          </div>
        )}
      </LanguageGrid>
      
      {selectedLanguages.length > 0 && (
        <SelectedCount>
          {getSelectedLanguagesText ? getSelectedLanguagesText() : `已选择 ${selectedLanguages.length} 种语言`}
        </SelectedCount>
      )}
    </Container>
  );
};