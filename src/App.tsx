import { useState, useEffect } from 'react';
import styled from 'styled-components';
import toast, { Toaster } from 'react-hot-toast';
import { TextInput } from './components/TextInput';
import { LanguageSelector } from './components/LanguageSelector';
import { TranslationResults } from './components/TranslationResults';
import { TranslationHistory } from './components/TranslationHistory';
import { AIConfigModal } from './components/AIConfigModal';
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
  const [translationMethod, setTranslationMethod] = useState<'google' | 'proxy' | 'ai'>(() => {
    const savedMethod = localStorage.getItem('default-translation-method');
    return (savedMethod as 'google' | 'proxy' | 'ai') || 'ai';
  });
  const [proxyWarning, setProxyWarning] = useState<string | null>(null);
  const [detectedLanguage, setDetectedLanguage] = useState<string>('auto');
  const [showHistory, setShowHistory] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [showAIConfig, setShowAIConfig] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [aiConfig, setAiConfig] = useState({
    apiKey: 'sk-eocbxqvkwhykgatibqwplhnzozbgoxmxpzbttfvrccylpxxa',
    embeddingModel: 'netease-youdao/bce-embedding-base_v1',
    translationModel: 'tencent/Hunyuan-MT-7B',
    baseUrl: 'https://api.trajectoryflow.com'
  });
  const [detectionMethod, setDetectionMethod] = useState<'ai' | 'bing' | 'auto'>(() => {
    const savedMethod = localStorage.getItem('detection-method');
    return (savedMethod as 'ai' | 'bing' | 'auto') || 'bing';
  });
  const [showDetectionFeedback, setShowDetectionFeedback] = useState(false);
  const [detectedLanguageResult, setDetectedLanguageResult] = useState<string>('');
  const [hasShownDetectionPrompt, setHasShownDetectionPrompt] = useState(() => {
    return localStorage.getItem('has-shown-detection-prompt') === 'true';
  });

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

  // 自动语言检测
  useEffect(() => {
    // 如果用户手动选择了非自动检测的语言，则不进行自动检测
    if (sourceLanguage !== 'auto') {
      return;
    }
    
    // 如果输入文本为空或太短，不进行检测
    if (!inputText.trim() || inputText.length < 2) {
      setDetectedLanguage('auto');
      return;
    }
    
    // 对于较短的文本，提前开始检测以提升响应速度
    const isShortText = inputText.length < 50;

    // 定义一个变量跟踪用户是否停止输入
    let typingTimeout: NodeJS.Timeout;
    
    // 设置检测状态
    setIsDetecting(true);
    
    // 防抖处理，仅在用户停止输入2秒后才进行检测
    typingTimeout = setTimeout(async () => {
      try {
        let detected: string;
        
        // 根据用户选择的检测方式进行检测
        if (detectionMethod === 'ai') {
          detected = await translationService.detectLanguageAI(inputText);
        } else if (detectionMethod === 'bing') {
          detected = await translationService.detectLanguageBing(inputText);
        } else {
          // auto模式：优先AI，失败则使用本地检测
          try {
            detected = await translationService.detectLanguageAI(inputText);
          } catch (error) {
            detected = await translationService.detectLanguage(inputText);
          }
        }
        
        setDetectedLanguage(detected);
        setDetectedLanguageResult(detected);
        
        // 只在第一次检测时显示反馈弹窗
        if (detected !== 'auto' && !hasShownDetectionPrompt) {
          setShowDetectionFeedback(true);
          setHasShownDetectionPrompt(true);
          localStorage.setItem('has-shown-detection-prompt', 'true');
        }
      } catch (error) {
        console.warn('Language detection failed:', error);
        setDetectedLanguage('auto');
        } finally {
          setIsDetecting(false);
        }
      }, isShortText ? 500 : 1000); // 短文本500ms，长文本1秒防抖

      // 清理函数
      return () => clearTimeout(typingTimeout);
    }, [inputText, sourceLanguage, detectionMethod]);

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
      // 使用选择的源语言或已检测的语言
      const actualSourceLanguage = sourceLanguage === 'auto' ? detectedLanguage : sourceLanguage;
      
      // 初始化结果数组，确保它始终有值
      let results: TranslationResult[] = [];
      
      if (translationMethod === 'google') {
        results = await translationService.translateText(inputText, selectedLanguages, actualSourceLanguage);
        
        // 检查是否有需要代理的错误
        const proxyErrors = results.filter(r => r.error?.needsProxy).length;
        const totalErrors = results.filter(r => r.error).length;
        
        if (proxyErrors > 0) {
          if (proxyErrors === results.length) {
            // 所有翻译都失败，提示用户使用代理或切换服务
            setProxyWarning('无法访问谷歌翻译服务，请检查网络或开启代理。你也可以切换到备用翻译服务或AI翻译。');
          } else if (proxyErrors > results.length * 0.3) {
            // 部分翻译失败，提示用户考虑使用代理
            setProxyWarning(`${proxyErrors} 个语言翻译失败，可能需要代理或网络优化。建议尝试切换到备用翻译服务或AI翻译。`);
          }
        } else if (totalErrors > results.length * 0.5) {
          // 超过50%失败，尝试切换到备用服务
          console.warn('谷歌翻译失败率过高，自动切换到备用服务');
          setError('谷歌翻译服务不稳定，正在切换到备用翻译服务...');
          results = await translationService.translateTextProxy(inputText, selectedLanguages, actualSourceLanguage);
          setTranslationMethod('proxy');
          setError(null);
        }
      } else if (translationMethod === 'proxy') {
        results = await translationService.translateTextProxy(inputText, selectedLanguages, actualSourceLanguage);
      } else if (translationMethod === 'ai') {
        results = await translationService.translateTextAI(inputText, selectedLanguages, actualSourceLanguage);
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
    let newMethod: 'google' | 'proxy' | 'ai';
    
    if (translationMethod === 'google') {
      newMethod = 'proxy';
    } else if (translationMethod === 'proxy') {
      newMethod = 'ai';
    } else {
      newMethod = 'google';
    }
    
    setTranslationMethod(newMethod);
    // 保存用户选择的翻译方法到localStorage
    localStorage.setItem('default-translation-method', newMethod);
    setProxyWarning(null);
    
    // 显示切换提示
    if (newMethod === 'google') {
      toast('⚠️ 已切换到谷歌翻译\n注意：英文句号 "." 可能会异常转换为中文句号 "。"', {
        duration: 4000,
        icon: '🚀'
      });
    } else if (newMethod === 'proxy') {
      toast.success('✓ 已切换到备用翻译服务\n无需代理，标点符号处理更准确', {
        duration: 3000,
        icon: '🔄'
      });
    } else if (newMethod === 'ai') {
      toast.success('🤖 已切换到AI翻译服务\n使用轨迹流动API，翻译质量更高', {
        duration: 3000,
        icon: '🤖'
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

  const handleAIConfigChange = (field: string, value: string) => {
    setAiConfig(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSaveAIConfig = () => {
    translationService.updateAIConfig(aiConfig);
    setShowAIConfig(false);
    toast.success('✓ AI配置已保存', {
      duration: 2000,
      icon: '🤖'
    });
  };

  const handleTestAIConnection = async () => {
    try {
      const result = await translationService.testAIConnection();
      if (result.success) {
        toast.success(result.message, {
          duration: 3000,
          icon: '✅'
        });
      } else {
        toast.error(result.message, {
          duration: 4000,
          icon: '❌'
        });
      }
    } catch (error) {
      toast.error('测试连接失败', {
        duration: 3000,
        icon: '❌'
      });
    }
  };

  const handleSetDefaultMethod = (method: 'google' | 'proxy' | 'ai') => {
    setTranslationMethod(method);
    localStorage.setItem('default-translation-method', method);
    setShowConfig(false);
    toast.success(`默认翻译方法已设置为: ${
      method === 'google' ? '谷歌直连' : 
      method === 'proxy' ? '备用服务' : 
      'AI翻译'
    }`);
  };

  // 处理检测结果反馈
  const handleDetectionFeedback = (accepted: boolean) => {
    if (accepted) {
      // 不改变源语言选择，保持自动检测
      const languageName = SUPPORTED_LANGUAGES.find(l => l.code === detectedLanguageResult)?.name || detectedLanguageResult;
      toast.success(`✓ 已确认检测到语言: ${languageName}`, {
        duration: 2000,
        icon: '🔍'
      });
    } else {
      toast('检测结果已忽略，您可以手动选择源语言', {
        duration: 3000,
        icon: 'ℹ️'
      });
    }
    setShowDetectionFeedback(false);
  };

  // 切换检测方式
  const handleDetectionMethodChange = (method: 'ai' | 'bing' | 'auto') => {
    setDetectionMethod(method);
    localStorage.setItem('detection-method', method);
    toast.success(`检测方式已切换为: ${
      method === 'ai' ? 'AI检测' : 
      method === 'bing' ? 'Bing检测' : 
      '自动检测'
    }`, {
      duration: 2000,
      icon: '🔍'
    });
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
              翻译方法: {
                translationMethod === 'google' ? '谷歌直连' : 
                translationMethod === 'proxy' ? '备用服务' : 
                'AI翻译'
              }
              {translationMethod === 'proxy' && (
                <span style={{ color: '#28a745', marginLeft: '5px' }}>✓ 推荐</span>
              )}
              {translationMethod === 'ai' && (
                <span style={{ color: '#007bff', marginLeft: '5px' }}>🤖 AI</span>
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
            {translationMethod === 'ai' && (
              <SettingsButton onClick={() => setShowAIConfig(true)}>
                <FaCog />
                AI配置
              </SettingsButton>
            )}
            <SettingsButton onClick={() => setShowConfig(true)}>
              <FaCog />
              配置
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
            detectedLanguage={detectedLanguage}
            isDetecting={isDetecting}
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

      <AIConfigModal
        isOpen={showAIConfig}
        onClose={() => setShowAIConfig(false)}
        config={aiConfig}
        onConfigChange={handleAIConfigChange}
        onSave={handleSaveAIConfig}
        onTestConnection={handleTestAIConnection}
      />

      {/* 配置模态框 */}
      {showConfig && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }} onClick={() => setShowConfig(false)}>
          <div style={{
            background: 'white',
            padding: '30px',
            borderRadius: '12px',
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.25)',
            width: '90%',
            maxWidth: '600px',
            animation: 'fadeIn 0.3s ease-out'
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px',
              borderBottom: '1px solid #eee',
              paddingBottom: '15px'
            }}>
              <h2 style={{ margin: 0, fontSize: '24px', color: '#333' }}>配置设置</h2>
              <button
                onClick={() => setShowConfig(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '24px',
                  color: '#666',
                  cursor: 'pointer',
                  padding: '5px',
                  borderRadius: '50%',
                  transition: 'all 0.2s'
                }}
              >
                ×
              </button>
            </div>
            
            <div style={{
              background: '#e3f2fd',
              border: '1px solid #bbdefb',
              borderRadius: '8px',
              padding: '15px',
              marginBottom: '20px',
              color: '#1565c0',
              fontSize: '14px',
              lineHeight: '1.5'
            }}>
              <strong>💡 说明：</strong><br />
              配置翻译服务和语言检测方式，以获得最佳的翻译体验。
            </div>

            {/* 语言检测方式选择 */}
            <div style={{ marginBottom: '30px' }}>
              <h3 style={{ margin: '0 0 15px 0', fontSize: '18px', color: '#333' }}>语言检测方式</h3>
              {[
                { value: 'ai', label: 'AI检测', desc: '使用AI模型进行智能语言检测，准确度高' },
                { value: 'bing', label: 'Bing检测', desc: '使用Bing翻译API进行语言检测，速度快' },
                { value: 'auto', label: '自动检测', desc: '优先使用AI检测，失败时使用本地检测' }
              ].map((option) => (
                <div
                  key={option.value}
                  style={{
                    padding: '15px',
                    border: `2px solid ${detectionMethod === option.value ? '#007bff' : '#e0e0e0'}`,
                    borderRadius: '8px',
                    marginBottom: '10px',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    background: detectionMethod === option.value ? '#f8f9ff' : 'white'
                  }}
                  onClick={() => handleDetectionMethodChange(option.value as 'ai' | 'bing' | 'auto')}
                >
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    marginBottom: '5px'
                  }}>
                    <input
                      type="radio"
                      checked={detectionMethod === option.value}
                      onChange={() => {}}
                      style={{ marginRight: '10px' }}
                    />
                    <strong style={{ fontSize: '16px', color: '#333' }}>{option.label}</strong>
                    {option.value === 'ai' && (
                      <span style={{ color: '#007bff', marginLeft: '10px', fontSize: '12px' }}>🤖 AI</span>
                    )}
                    {option.value === 'bing' && (
                      <span style={{ color: '#28a745', marginLeft: '10px', fontSize: '12px' }}>🔍 Bing</span>
                    )}
                  </div>
                  <div style={{ fontSize: '14px', color: '#666', marginLeft: '24px' }}>
                    {option.desc}
                  </div>
                </div>
              ))}
            </div>

            {/* 翻译服务选择 */}
            <div style={{ marginBottom: '30px' }}>
              <h3 style={{ margin: '0 0 15px 0', fontSize: '18px', color: '#333' }}>默认翻译服务</h3>
              {[
                { value: 'google', label: '谷歌直连', desc: '直接调用Google翻译API，速度快但可能不稳定' },
                { value: 'proxy', label: '备用服务', desc: '使用MyMemory翻译服务，稳定可靠，推荐使用' },
                { value: 'ai', label: 'AI翻译', desc: '使用SiliconFlow AI翻译，质量高，支持上下文理解' }
              ].map((option) => (
                <div
                  key={option.value}
                  style={{
                    padding: '15px',
                    border: `2px solid ${translationMethod === option.value ? '#007bff' : '#e0e0e0'}`,
                    borderRadius: '8px',
                    marginBottom: '10px',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    background: translationMethod === option.value ? '#f8f9ff' : 'white'
                  }}
                  onClick={() => handleSetDefaultMethod(option.value as 'google' | 'proxy' | 'ai')}
                >
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    marginBottom: '5px'
                  }}>
                    <input
                      type="radio"
                      checked={translationMethod === option.value}
                      onChange={() => {}}
                      style={{ marginRight: '10px' }}
                    />
                    <strong style={{ fontSize: '16px', color: '#333' }}>{option.label}</strong>
                    {option.value === 'proxy' && (
                      <span style={{ color: '#28a745', marginLeft: '10px', fontSize: '12px' }}>✓ 推荐</span>
                    )}
                    {option.value === 'ai' && (
                      <span style={{ color: '#007bff', marginLeft: '10px', fontSize: '12px' }}>🤖 AI</span>
                    )}
                  </div>
                  <div style={{ fontSize: '14px', color: '#666', marginLeft: '24px' }}>
                    {option.desc}
                  </div>
                </div>
              ))}
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              borderTop: '1px solid #eee',
              paddingTop: '20px'
            }}>
              <button
                onClick={() => setShowConfig(false)}
                style={{
                  padding: '10px 20px',
                  background: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '600'
                }}
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 检测结果反馈弹窗 */}
      {showDetectionFeedback && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1001
        }} onClick={() => setShowDetectionFeedback(false)}>
          <div style={{
            background: 'white',
            padding: '30px',
            borderRadius: '12px',
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.25)',
            width: '90%',
            maxWidth: '400px',
            animation: 'fadeIn 0.3s ease-out'
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{
              textAlign: 'center',
              marginBottom: '25px'
            }}>
              <div style={{
                fontSize: '48px',
                marginBottom: '15px'
              }}>🔍</div>
              <h3 style={{ margin: '0 0 10px 0', fontSize: '20px', color: '#333' }}>
                语言检测结果
              </h3>
              <p style={{ margin: 0, color: '#666', fontSize: '14px' }}>
                自动检测: <strong>{SUPPORTED_LANGUAGES.find(l => l.code === detectedLanguageResult)?.name || detectedLanguageResult}</strong>
              </p>
            </div>
            
            <div style={{
              display: 'flex',
              gap: '15px',
              justifyContent: 'center'
            }}>
              <button
                onClick={() => handleDetectionFeedback(false)}
                style={{
                  padding: '10px 20px',
                  background: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '600'
                }}
              >
                不准确
              </button>
              <button
                onClick={() => handleDetectionFeedback(true)}
                style={{
                  padding: '10px 20px',
                  background: '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '600'
                }}
              >
                确认使用
              </button>
            </div>
          </div>
        </div>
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
