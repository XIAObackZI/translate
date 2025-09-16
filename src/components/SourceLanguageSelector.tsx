import React, { useState, useMemo } from 'react';
import styled from 'styled-components';
import { SUPPORTED_LANGUAGES } from '../services/translationService';
import type { Language } from '../services/translationService';
import { FaSearch } from 'react-icons/fa';

interface SourceLanguageSelectorProps {
  selectedLanguage: string;
  onLanguageChange: (languageCode: string) => void;
}

const Container = styled.div`
  position: relative;
  display: inline-block;
  min-width: 200px;
`;

const SelectButton = styled.button`
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #ddd;
  background: white;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  transition: all 0.2s;
  text-align: left;

  &:hover {
    background: #f0f0f0;
    border-color: #ccc;
  }

  &:focus {
    outline: none;
    border-color: #2196f3;
    box-shadow: 0 0 0 2px rgba(33, 150, 243, 0.1);
  }
`;

const Dropdown = styled.div<{ $isOpen: boolean }>`
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: white;
  border: 1px solid #ddd;
  border-top: none;
  border-radius: 0 0 4px 4px;
  max-height: 300px;
  overflow-y: auto;
  z-index: 1000;
  display: ${props => props.$isOpen ? 'block' : 'none'};
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  
  /* 隐藏滚动条但保持滚动功能 */
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE and Edge */
  
  &::-webkit-scrollbar {
    display: none; /* Chrome, Safari, Opera */
  }
`;

const SearchContainer = styled.div`
  position: relative;
  padding: 8px;
  border-bottom: 1px solid #eee;
`;

const SearchInput = styled.input`
  width: 100%;
  padding: 6px 8px 6px 30px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 12px;
  outline: none;
  box-sizing: border-box;

  &:focus {
    border-color: #2196f3;
  }
`;

const SearchIcon = styled(FaSearch)`
  position: absolute;
  left: 16px;
  top: 50%;
  transform: translateY(-50%);
  color: #999;
  font-size: 12px;
`;

const Option = styled.div`
  padding: 8px 12px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.2s;
  border-bottom: 1px solid #f5f5f5;

  &:hover {
    background: #f0f8ff;
  }

  &:last-child {
    border-bottom: none;
  }

  &.selected {
    background: #e3f2fd;
    color: #1976d2;
  }
`;

const Arrow = styled.span<{ $isOpen: boolean }>`
  transform: ${props => props.$isOpen ? 'rotate(180deg)' : 'rotate(0deg)'};
  transition: transform 0.2s;
  font-size: 12px;
  color: #666;
`;

export const SourceLanguageSelector: React.FC<SourceLanguageSelectorProps> = ({
  selectedLanguage,
  onLanguageChange
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // 添加自动检测选项
  const allLanguages = [
    { code: 'auto', name: 'Auto Detect 自动检测', nativeName: '自动检测' },
    ...SUPPORTED_LANGUAGES
  ];

  // 筛选语言
  const filteredLanguages = useMemo(() => {
    if (!searchTerm) return allLanguages;
    return allLanguages.filter(lang => 
      lang.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lang.nativeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lang.code.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm, allLanguages]);

  const selectedLang = allLanguages.find(lang => lang.code === selectedLanguage);

  const handleSelect = (languageCode: string) => {
    onLanguageChange(languageCode);
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleToggle = () => {
    setIsOpen(!isOpen);
    if (!isOpen) {
      setSearchTerm('');
    }
  };

  return (
    <Container>
      <SelectButton onClick={handleToggle}>
        <span>{selectedLang?.name || '选择语言'}</span>
        <Arrow $isOpen={isOpen}>▼</Arrow>
      </SelectButton>
      
      <Dropdown $isOpen={isOpen}>
        <SearchContainer>
          <SearchIcon />
          <SearchInput
            type="text"
            placeholder="搜索语言..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onClick={(e) => e.stopPropagation()}
          />
        </SearchContainer>
        
        {filteredLanguages.map((language: Language) => (
          <Option
            key={language.code}
            className={selectedLanguage === language.code ? 'selected' : ''}
            onClick={() => handleSelect(language.code)}
          >
            {language.name}
          </Option>
        ))}
        
        {filteredLanguages.length === 0 && (
          <Option>未找到匹配的语言</Option>
        )}
      </Dropdown>
    </Container>
  );
};