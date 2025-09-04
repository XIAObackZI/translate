import { useState, useEffect } from 'react';
import styled from 'styled-components';
import toast, { Toaster } from 'react-hot-toast';
import { TextInput } from './components/TextInput';
import { LanguageSelector } from './components/LanguageSelector';
import { TranslationResults } from './components/TranslationResults';
import { TranslationHistory } from './components/TranslationHistory';
import { translationService, SUPPORTED_LANGUAGES } from './services/translationService';
import type { TranslationResult } from './services/translationService';
import { FaGlobe, FaHistory, FaCog } from 'react-icons/fa';

const AppContainer = styled.div`
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
`;

const Header = styled.header`
  text-align: center;
  margin-bottom: 30px;
  color: white;
`;

const AppTitle = styled.h1`
  margin: 0;
  font-size: 2.5rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 15px;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
`;

const Subtitle = styled.p`
  margin: 10px 0 0 0;
  font-size: 1.1rem;
  opacity: 0.9;
  font-weight: 300;
`;

const MainContent = styled.main`
  max-width: 1200px;
  margin: 0 auto;
  background: white;
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
  overflow: hidden;
`;

const ContentSection = styled.section`
  padding: 30px;
`;

const TopBar = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 30px;
  background: #f8f9fa;
  border-bottom: 1px solid #e9ecef;
  flex-wrap: wrap;
  gap: 15px;
`;

const Stats = styled.div`
  display: flex;
  gap: 20px;
  align-items: center;
  flex-wrap: wrap;
`;

const StatItem = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  color: #666;
  font-size: 14px;
`;

const SettingsButton = styled.button`
  padding: 8px 16px;
  background: #6c757d;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s;

  &:hover {
    background: #5a6268;
  }
`;

const ProxyWarning = styled.div`
  background: #fff3cd;
  color: #856404;
  padding: 15px;
  border-radius: 6px;
  margin: 15px 0;
  border: 1px solid #ffeaa7;
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  line-height: 1.5;
  
  .icon {
    flex-shrink: 0;
    color: #f39c12;
  }
  
  .content {
    flex: 1;
  }
  
  .title {
    font-weight: 600;
    margin-bottom: 5px;
  }
  
  .suggestion {
    margin-top: 8px;
    font-size: 13px;
    opacity: 0.9;
  }
`;

const SwitchButton = styled.button`
  background: #17a2b8;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  margin-left: 10px;
  transition: all 0.2s;
  
  &:hover {
    background: #138496;
  }
`;

const ErrorMessage = styled.div`
  background: #f8d7da;
  color: #721c24;
  padding: 15px;
  border-radius: 6px;
  margin: 20px 0;
  border: 1px solid #f1aeb5;
`;

const LoadingOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  color: white;
  font-size: 18px;
`;

interface HistoryItem {
  id: string;
  text: string;
  results: TranslationResult[];
  timestamp: Date;
}

function App() {
  const [inputText, setInputText] = useState('');
  const [sourceLanguage, setSourceLanguage] = useState('auto');
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(['en']);
  const [translationResults, setTranslationResults] = useState<TranslationResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPopularOnly, setShowPopularOnly] = useState(true);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [translationMethod, setTranslationMethod] = useState<'google' | 'proxy'>('google');
  const [proxyWarning, setProxyWarning] = useState<string | null>(null);
  const [detectedLanguage, setDetectedLanguage] = useState<string>('auto');
  const [showHistory, setShowHistory] = useState(false);

  // 从localStorage加载历史记录
  useEffect(() => {
    const savedHistory = localStorage.getItem('translation-history');
    if (savedHistory) {
      try {
        const parsed = JSON.parse(savedHistory);
        setHistory(parsed.map((item: any) => ({
          ...item,
          timestamp: new Date(item.timestamp)
        })));
      } catch (error) {
        console.error('Failed to load history:', error);
      }
    }
    
    // 每次进入网页都显示谷歌直连翻译提示（当翻译方法为谷歌直连时）
    if (translationMethod === 'google') {
      setTimeout(() => {
        toast('⚠️ 重要提示\n谷歌直连翻译英文符号 "." 会异常处理为 "。"\n建议优先使用备用翻译服务', {
          duration: 6000,
          icon: '📝',
          style: {
            maxWidth: '400px',
            fontSize: '14px'
          }
        });
      }, 2000); // 延迟2秒显示，让用户先看到界面
    }
  }, []);

  // 保存历史记录到localStorage
  useEffect(() => {
    localStorage.setItem('translation-history', JSON.stringify(history));
  }, [history]);

  const handleLanguageToggle = (languageCode: string) => {
    setSelectedLanguages(prev => 
      prev.includes(languageCode)
        ? prev.filter(code => code !== languageCode)
        : [...prev, languageCode]
    );
  };

  const handleSelectAllLanguages = () => {
    setSelectedLanguages(SUPPORTED_LANGUAGES.map(lang => lang.code));
  };

  const handleClearAllLanguages = () => {
    setSelectedLanguages([]);
  };

  const handleTranslate = async () => {
    if (!inputText.trim() || selectedLanguages.length === 0) {
      setError('请输入文本并选择至少一种目标语言');
      return;
    }

    setIsLoading(true);
    setError(null);
    setProxyWarning(null);
    setTranslationResults([]);

    try {
      let results: TranslationResult[];
      
      // 使用选择的源语言或自动检测
      const actualSourceLanguage = sourceLanguage;
      
      // 如果选择了自动检测，则进行语言检测
      if (translationMethod === 'google' && sourceLanguage === 'auto') {
        try {
          const detected = await translationService.detectLanguage(inputText);
          setDetectedLanguage(detected);
          console.log('检测到的语言:', detected);
        } catch (error) {
          console.warn('语言检测失败:', error);
        }
      } else {
        setDetectedLanguage(sourceLanguage);
      }
      
      if (translationMethod === 'google') {
        results = await translationService.translateText(inputText, selectedLanguages, actualSourceLanguage);
        
        // 检查是否有需要代理的错误
        const proxyErrors = results.filter(r => r.error?.needsProxy).length;
        const totalErrors = results.filter(r => r.error).length;
        
        if (proxyErrors > 0) {
          if (proxyErrors === results.length) {
            // 所有翻译都失败，提示用户使用代理或切换服务
            setProxyWarning('无法访问谷歌翻译服务，请检查网络或开启代理。你也可以切换到备用翻译服务。');
          } else if (proxyErrors > results.length * 0.3) {
            // 部分翻译失败，提示用户考虑使用代理
            setProxyWarning(`${proxyErrors} 个语言翻译失败，可能需要代理或网络优化。建议尝试切换到备用翻译服务。`);
          }
        } else if (totalErrors > results.length * 0.5) {
          // 超过50%失败，尝试切换到备用服务
          console.warn('谷歌翻译失败率过高，自动切换到备用服务');
          setError('谷歌翻译服务不稳定，正在切换到备用翻译服务...');
          results = await translationService.translateTextProxy(inputText, selectedLanguages, actualSourceLanguage);
          setTranslationMethod('proxy');
          setError(null);
        }
      } else {
        results = await translationService.translateTextProxy(inputText, selectedLanguages, actualSourceLanguage);
      }
      
      setTranslationResults(results);
      
      // 显示成功提示
      const successCount = results.filter(r => !r.error).length;
      const failCount = results.filter(r => r.error).length;
      
      if (successCount > 0) {
        if (failCount === 0) {
          toast.success(`✓ 翻译完成！成功翻译到 ${successCount} 种语言`, {
            duration: 2000,
            icon: '🎉'
          });
        } else {
          toast(`⚠️ 部分翻译完成\n成功: ${successCount} 个，失败: ${failCount} 个`, {
            duration: 3000,
            icon: '⚠️'
          });
        }
      }
      
      // 添加到历史记录
      const historyItem: HistoryItem = {
        id: Date.now().toString(),
        text: inputText,
        results,
        timestamp: new Date()
      };
      
      setHistory(prev => [historyItem, ...prev.slice(0, 19)]); // 保留最近20条记录
      
    } catch (error) {
      console.error('Translation failed:', error);
      setError('翻译失败，请检查网络连接或稍后重试。');
    } finally {
      setIsLoading(false);
    }
  };

  const handleMethodSwitch = () => {
    const newMethod = translationMethod === 'google' ? 'proxy' : 'google';
    setTranslationMethod(newMethod);
    setProxyWarning(null);
    
    // 显示切换提示
    if (newMethod === 'google') {
      toast('⚠️ 已切换到谷歌翻译\n注意：英文句号 "." 可能会异常转换为中文句号 "。"', {
        duration: 4000,
        icon: '🚀'
      });
    } else {
      toast.success('✓ 已切换到备用翻译服务（推荐）\n无需代理，标点符号处理更准确', {
        duration: 3000,
        icon: '🔄'
      });
    }
  };

  const handleSwitchToProxy = () => {
    setTranslationMethod('proxy');
    setProxyWarning(null);
    
    toast.success('✓ 已切换到备用服务\n正在重新翻译...', {
      duration: 2000,
      icon: '🔄'
    });
    
    // 自动重新翻译
    if (inputText.trim() && selectedLanguages.length > 0) {
      setTimeout(() => {
        handleTranslate();
      }, 500);
    }
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('translation-history');
    toast.success('✓ 已清空翻译历史', {
      duration: 2000,
      icon: '🗑️'
    });
  };

  const handleLoadHistoryItem = (item: HistoryItem) => {
    setInputText(item.text);
    setTranslationResults(item.results);
    // 提取历史记录中使用的目标语言
    const usedLanguages = item.results.map(r => r.targetLanguage);
    setSelectedLanguages(usedLanguages);
    setShowHistory(false);
  };

  const toggleHistory = () => {
    setShowHistory(!showHistory);
  };

  // 获取已选择语言的显示文本
  const getSelectedLanguagesText = () => {
    if (selectedLanguages.length === 0) {
      return '未选择语言';
    }
    
    const languageNames = selectedLanguages.map(code => {
      const lang = SUPPORTED_LANGUAGES.find(l => l.code === code);
      if (!lang) return code;
      
      // 提取中文名称部分
      const match = lang.name.match(/\s([\u4e00-\u9fff]+)$/);
      return match ? match[1] : lang.name.split(' ')[0];
    });
    
    const displayText = languageNames.slice(0, 3).join('、');
    const moreCount = selectedLanguages.length - 3;
    
    return `已选择 ${selectedLanguages.length} 种语言（${displayText}${moreCount > 0 ? ` 等${moreCount + 3}种` : ''}）`;
  };

  return (
    <AppContainer>
      <Header>
        <AppTitle>
          <FaGlobe size={40} />
          谷歌翻译助手
        </AppTitle>
        <Subtitle>一次翻译，多种语言 - 专业多语言翻译工具</Subtitle>
      </Header>

      <MainContent>
        <TopBar>
          <Stats>
            <StatItem>
              <FaGlobe />
              支持 {SUPPORTED_LANGUAGES.length} 种语言
            </StatItem>
            <StatItem>
              <FaHistory />
              历史记录: {history.length} 条
            </StatItem>
            <StatItem>
              翻译方法: {translationMethod === 'google' ? '谷歌直连' : '备用服务'}
              {translationMethod === 'proxy' && (
                <span style={{ color: '#28a745', marginLeft: '5px' }}>✓ 推荐</span>
              )}
            </StatItem>
          </Stats>
          <div style={{ display: 'flex', gap: '10px' }}>
            <SettingsButton onClick={handleMethodSwitch}>
              <FaCog />
              切换翻译方法
            </SettingsButton>
            <SettingsButton onClick={toggleHistory}>
              <FaHistory />
              {showHistory ? '隐藏历史' : '查看历史'}
            </SettingsButton>
            <SettingsButton onClick={clearHistory}>
              <FaHistory />
              清空历史
            </SettingsButton>
          </div>
        </TopBar>

        <ContentSection>
          {error && (
            <ErrorMessage>
              {error}
            </ErrorMessage>
          )}

          {proxyWarning && (
            <ProxyWarning>
              <div className="icon">
                <FaCog size={16} />
              </div>
              <div className="content">
                <div className="title">网络访问提示</div>
                <div>{proxyWarning}</div>
                <div className="suggestion">
                  建议方案：
                  1. 开启 VPN 或代理服务后重试谷歌翻译
                  <br />
                  2. 使用备用翻译服务（可能翻译质量略低）
                  <SwitchButton onClick={handleSwitchToProxy}>
                    切换到备用服务
                  </SwitchButton>
                </div>
              </div>
            </ProxyWarning>
          )}

          <TextInput
            text={inputText}
            onTextChange={setInputText}
            onTranslate={handleTranslate}
            isLoading={isLoading}
            selectedLanguagesCount={selectedLanguages.length}
            sourceLanguage={sourceLanguage}
            onSourceLanguageChange={setSourceLanguage}
          />

          <LanguageSelector
            selectedLanguages={selectedLanguages}
            onLanguageToggle={handleLanguageToggle}
            onSelectAll={handleSelectAllLanguages}
            onClearAll={handleClearAllLanguages}
            showPopularOnly={showPopularOnly}
            onToggleView={() => setShowPopularOnly(!showPopularOnly)}
            getSelectedLanguagesText={getSelectedLanguagesText}
          />

          <TranslationResults
            results={translationResults}
            isLoading={isLoading}
            originalText={inputText}
            detectedLanguage={detectedLanguage}
          />

          {showHistory && (
            <TranslationHistory
              history={history}
              onClearHistory={clearHistory}
              onLoadHistoryItem={handleLoadHistoryItem}
            />
          )}
        </ContentSection>
      </MainContent>

      {isLoading && (
        <LoadingOverlay>
          正在翻译中，请稍候...
        </LoadingOverlay>
      )}
      
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#363636',
            color: '#fff',
            borderRadius: '8px',
            fontSize: '14px',
            maxWidth: '350px'
          },
          success: {
            style: {
              background: '#10b981',
            },
          },
          error: {
            style: {
              background: '#ef4444',
            },
          },
        }}
      />
    </AppContainer>
  );
}

export default App;
