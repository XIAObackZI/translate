import React, { useState } from 'react';
import styled from 'styled-components';
import toast from 'react-hot-toast';
import { FaCopy, FaCheck, FaExternalLinkAlt } from 'react-icons/fa';
import type { TranslationResult } from '../services/translationService';

interface TranslationResultsProps {
  results: TranslationResult[];
  isLoading: boolean;
  originalText: string;
  detectedLanguage?: string;
}

const Container = styled.div`
  margin-top: 20px;
`;

const Title = styled.h3`
  margin: 0 0 15px 0;
  color: #333;
  font-size: 18px;
`;

const LoadingMessage = styled.div`
  text-align: center;
  padding: 40px;
  color: #666;
  font-size: 16px;
  background: #f9f9f9;
  border-radius: 8px;
  border: 1px solid #eee;
`;

const ResultsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 15px;
`;

const ResultCard = styled.div`
  background: white;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 15px;
  transition: all 0.3s ease;
  position: relative;

  &:hover {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    border-color: #2196f3;
  }
`;

const LanguageHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #f0f0f0;
`;

const LanguageName = styled.h4`
  margin: 0;
  color: #2196f3;
  font-size: 16px;
  font-weight: 600;
`;

const ActionButtons = styled.div`
  display: flex;
  gap: 8px;
`;

const ActionButton = styled.button`
  padding: 6px 8px;
  border: none;
  background: #f5f5f5;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 4px;
  transition: all 0.2s;

  &:hover {
    background: #e9e9e9;
  }

  &.copied {
    background: #4caf50;
    color: white;
  }

  &.translate-link {
    background: #ff9800;
    color: white;

    &:hover {
      background: #f57c00;
    }
  }
`;

const TranslatedText = styled.div`
  font-size: 15px;
  line-height: 1.6;
  color: #333;
  background: #fafafa;
  padding: 12px;
  border-radius: 6px;
  border-left: 4px solid #2196f3;
  word-wrap: break-word;
  white-space: pre-wrap;
`;

const ErrorText = styled(TranslatedText)`
  background: #fff5f5;
  border-left-color: #f44336;
  color: #d32f2f;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 60px 20px;
  color: #999;
  font-size: 16px;
  background: #fafafa;
  border-radius: 8px;
  border: 2px dashed #ddd;
`;

export const TranslationResults: React.FC<TranslationResultsProps> = ({
  results,
  isLoading,
  originalText,
  detectedLanguage = 'auto'
}) => {
  const [copiedStates, setCopiedStates] = useState<{ [key: string]: boolean }>({});

  // 为非中文语言添加中文名称显示，中文语言则缩短显示
  const getLanguageDisplayName = (fullName: string, langCode: string): string => {
    // 中文语言（简体和繁体）不需要添加中文提示，直接缩短显示
    if (langCode === 'zh-cn' || langCode === 'zh-tw') {
      const match = fullName.match(/^([^\u4e00-\u9fff]+)/);
      if (match && match[1]) {
        return match[1].trim();
      }
      return fullName;
    }
    
    // 其他语言显示格式：English（英语）
    const languageMap: { [key: string]: string } = {
      'en': 'English（英语）',
      'ja': 'Japanese（日语）',
      'ko': 'Korean（韩语）',
      'fr': 'French（法语）',
      'de': 'German（德语）',
      'es': 'Spanish（西班牙语）',
      'it': 'Italian（意大利语）',
      'pt': 'Portuguese（葡萄牙语）',
      'ru': 'Russian（俄语）',
      'uk': 'Ukrainian（乌克兰语）',
      'ar': 'Arabic（阿拉伯语）',
      'hi': 'Hindi（印地语）',
      'th': 'Thai（泰语）',
      'vi': 'Vietnamese（越南语）',
      'tr': 'Turkish（土耳其语）',
      'pl': 'Polish（波兰语）',
      'nl': 'Dutch（荷兰语）',
      'sv': 'Swedish（瑞典语）',
      'da': 'Danish（丹麦语）',
      'no': 'Norwegian（挪威语）',
      'fi': 'Finnish（芬兰语）',
      'cs': 'Czech（捷克语）',
      'sk': 'Slovak（斯洛伐克语）',
      'hu': 'Hungarian（匈牙利语）',
      'ro': 'Romanian（罗马尼亚语）',
      'bg': 'Bulgarian（保加利亚语）',
      'hr': 'Croatian（克罗地亚语）',
      'sl': 'Slovenian（斯洛文尼亚语）',
      'et': 'Estonian（爱沙尼亚语）',
      'lv': 'Latvian（拉脱维亚语）',
      'lt': 'Lithuanian（立陶宛语）',
      'mt': 'Maltese（马耳他语）',
      'ga': 'Irish（爱尔兰语）'
    };
    
    return languageMap[langCode] || fullName;
  };

  const handleCopy = async (text: string, langCode: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedStates(prev => ({ ...prev, [langCode]: true }));
      
      // 获取语言名称
      const result = results.find(r => r.targetLanguage === langCode);
      const languageName = result?.languageName || langCode;
      
      toast.success(`✓ 已复制 ${languageName} 翻译结果`, {
        duration: 1500,
        icon: '📋'
      });
      
      setTimeout(() => {
        setCopiedStates(prev => ({ ...prev, [langCode]: false }));
      }, 2000);
    } catch (error) {
      console.error('复制失败:', error);
      toast.error('复制失败，请手动选中复制', {
        duration: 2000,
        icon: '❌'
      });
    }
  };

  const openGoogleTranslate = (originalText: string, targetLang: string) => {
    // 谷歌翻译官方语言代码映射（与谷歌翻译网站保持完全一致）
    const googleLanguageMap: { [key: string]: string } = {
      'zh-cn': 'zh',    // 中文简体：zh
      'zh-tw': 'zh-TW', // 中文繁体：zh-TW
      'en': 'en',
      'ja': 'ja',
      'ko': 'ko',
      'fr': 'fr',
      'de': 'de',
      'es': 'es',
      'it': 'it',
      'pt': 'pt',
      'ru': 'ru',
      'uk': 'uk',     // 乌克兰语
      'ar': 'ar',
      'hi': 'hi',
      'th': 'th',
      'vi': 'vi',
      'tr': 'tr',
      'pl': 'pl',
      'nl': 'nl',
      'sv': 'sv',
      'da': 'da',
      'no': 'no',
      'fi': 'fi',
      'cs': 'cs',
      'sk': 'sk',
      'hu': 'hu',
      'ro': 'ro',
      'bg': 'bg',
      'hr': 'hr',
      'sl': 'sl',
      'et': 'et',
      'lv': 'lv',
      'lt': 'lt',
      'mt': 'mt',
      'ga': 'ga'
    };
    
    // 使用检测到的语言作为源语言，确保语言代码正确映射
    let sourceLang = 'auto';
    if (detectedLanguage && detectedLanguage !== 'auto') {
      sourceLang = googleLanguageMap[detectedLanguage] || detectedLanguage;
    }
    
    const mappedTargetLang = googleLanguageMap[targetLang] || targetLang;
    
    // 构建谷歌翻译URL，确保参数正确
    const url = `https://translate.google.com/?sl=${sourceLang}&tl=${mappedTargetLang}&text=${encodeURIComponent(originalText)}`;
    console.log(`跳转到谷歌翻译: ${sourceLang} -> ${mappedTargetLang}`, url);
    window.open(url, '_blank');
  };

  if (isLoading) {
    return (
      <Container>
        <Title>翻译中...</Title>
        <LoadingMessage>
          正在翻译到选定的语言，请稍候...
        </LoadingMessage>
      </Container>
    );
  }

  if (!results || results.length === 0) {
    return (
      <Container>
        <Title>翻译结果</Title>
        <EmptyState>
          请输入要翻译的文本并选择目标语言
        </EmptyState>
      </Container>
    );
  }

  return (
    <Container>
      <Title>翻译结果 ({results.length} 种语言)</Title>
      <ResultsGrid>
        {results.map((result) => (
          <ResultCard key={result.targetLanguage}>
            <LanguageHeader>
              <LanguageName>{getLanguageDisplayName(result.languageName, result.targetLanguage)}</LanguageName>
              <ActionButtons>
                <ActionButton
                  className={copiedStates[result.targetLanguage] ? 'copied' : ''}
                  onClick={() => handleCopy(result.translatedText, result.targetLanguage)}
                  title="复制翻译结果"
                >
                  {copiedStates[result.targetLanguage] ? <FaCheck /> : <FaCopy />}
                  {copiedStates[result.targetLanguage] ? '已复制' : '复制'}
                </ActionButton>
                <ActionButton
                  className="translate-link"
                  onClick={() => openGoogleTranslate(originalText, result.targetLanguage)}
                  title="在谷歌翻译中打开"
                >
                  <FaExternalLinkAlt />
                  谷歌翻译
                </ActionButton>
              </ActionButtons>
            </LanguageHeader>
            {(result.error || result.translatedText.startsWith('翻译失败')) ? (
              <ErrorText>
                {result.translatedText}
                {result.error?.needsProxy && (
                  <div style={{ marginTop: '8px', fontSize: '13px', opacity: '0.8' }}>
                    提示：可能需要代理或网络优化
                  </div>
                )}
              </ErrorText>
            ) : (
              <TranslatedText>{result.translatedText}</TranslatedText>
            )}
          </ResultCard>
        ))}
      </ResultsGrid>
    </Container>
  );
};