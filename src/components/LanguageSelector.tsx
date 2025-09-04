import React from 'react';
import styled from 'styled-components';
import { SUPPORTED_LANGUAGES, POPULAR_LANGUAGES } from '../services/translationService';
import type { Language } from '../services/translationService';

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
  gap: 10px;
`;

const Title = styled.h3`
  margin: 0;
  color: #333;
  font-size: 18px;
`;

const ButtonGroup = styled.div`
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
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
  const languagesToShow = showPopularOnly
    ? SUPPORTED_LANGUAGES.filter(lang => POPULAR_LANGUAGES.includes(lang.code))
    : SUPPORTED_LANGUAGES;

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
    <Container>
      <Header>
        <Title>选择目标语言</Title>
        <ButtonGroup>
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
        </ButtonGroup>
      </Header>
      
      <LanguageGrid>
        {languagesToShow.map((language: Language) => (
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
        ))}
      </LanguageGrid>
      
      {selectedLanguages.length > 0 && (
        <SelectedCount>
          {getSelectedLanguagesText ? getSelectedLanguagesText() : `已选择 ${selectedLanguages.length} 种语言`}
        </SelectedCount>
      )}
    </Container>
  );
};