import { useState, useEffect } from 'react';
import styled from 'styled-components';
import { Toaster } from 'react-hot-toast';
import { TextInput } from './components/TextInput';
import { LanguageSelector } from './components/LanguageSelector';
import { TranslationResults } from './components/TranslationResults';
import { HistoryModal } from './components/HistoryModal';
import { AIConfigModal } from './components/AIConfigModal';
import { TranslationMethodSelector } from './components/TranslationMethodSelector';
import { ConfigModal } from './components/ConfigModal';
import { translationService, SUPPORTED_LANGUAGES } from './services/translationService';
import { notificationService } from './services/notificationService';
import { detectionService, type DetectionMethod, type DetectionResult } from './services/detectionService';
import { aiModelService, type AIModelConfig } from './services/aiModelService';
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
  const [translationMethod, setTranslationMethod] = useState<'google' | 'proxy' | 'ai' | 'bing'>(() => {
    const savedMethod = localStorage.getItem('default-translation-method');
    return (savedMethod as 'google' | 'proxy' | 'ai' | 'bing') || 'proxy';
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
    baseUrl: 'https://api.siliconflow.cn'
  });
  const [currentAIModel, setCurrentAIModel] = useState<AIModelConfig | null>(null);
  const [detectionMethod, setDetectionMethod] = useState<DetectionMethod>(() => {
    const savedMethod = localStorage.getItem('detection-method');
    return (savedMethod as DetectionMethod) || 'bing';
  });
  const [showDetectionFeedback, setShowDetectionFeedback] = useState(false);
  const [detectedLanguageResult, setDetectedLanguageResult] = useState<string>('');
  const [hasShownDetectionPrompt, setHasShownDetectionPrompt] = useState(() => {
    return localStorage.getItem('has-shown-detection-prompt') === 'true';
  });
  const [hasShownGoogleWarning, setHasShownGoogleWarning] = useState(() => {
    return localStorage.getItem('has-shown-google-warning') === 'true';
  });
  const [showDetectionPrompt, setShowDetectionPrompt] = useState(() => {
    return localStorage.getItem('show-detection-prompt') !== 'false';
  });
  const [showGoogleWarning, setShowGoogleWarning] = useState(() => {
    return localStorage.getItem('show-google-warning') !== 'false';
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
    
    // 初始化AI模型
    const currentModel = aiModelService.getCurrentModel();
    setCurrentAIModel(currentModel);
    
    // 更新AI配置
    const modelConfig = aiModelService.getModelConfig();
    setAiConfig(prev => ({
      ...prev,
      ...modelConfig
    }));
    
    // 每次进入网页都显示谷歌直连翻译提示（当翻译方法为谷歌直连时）
    if (translationMethod === 'google' && showGoogleWarning && !hasShownGoogleWarning) {
      setTimeout(() => {
        notificationService.showGoogleWarning();
        setHasShownGoogleWarning(true);
        localStorage.setItem('has-shown-google-warning', 'true');
      }, 2000); // 延迟2秒显示，让用户先看到界面
    }
  }, [translationMethod, hasShownGoogleWarning]);

  // 保存历史记录到localStorage
  useEffect(() => {
    localStorage.setItem('translation-history', JSON.stringify(history));
  }, [history]);

  // 自动语言检测
  useEffect(() => {
    // 如果用户手动选择了非自动检测的语言，则不进行自动检测
    if (sourceLanguage !== 'auto') {
      setDetectedLanguage('auto');
      setIsDetecting(false);
      return;
    }
    
    // 如果输入文本为空或太短，不进行检测
    if (!inputText.trim() || inputText.length < 2) {
      setDetectedLanguage('auto');
      setIsDetecting(false);
      return;
    }
    
    // 对于较短的文本，提前开始检测以提升响应速度
    const isShortText = inputText.length < 50;
    const debounceTime = isShortText ? 500 : 1000;

    // 设置检测状态
    setIsDetecting(true);
    
    // 防抖处理，仅在用户停止输入后才进行检测
    const timeoutId = setTimeout(async () => {
      try {
        await detectionService.startDetection(
          inputText,
          detectionMethod,
          (result: DetectionResult) => {
            setDetectedLanguage(result.language);
            setDetectedLanguageResult(result.language);
            
            // 只在第一次检测时显示反馈弹窗
                  if (result.success && showDetectionPrompt && !hasShownDetectionPrompt) {
                    setShowDetectionFeedback(true);
                    setHasShownDetectionPrompt(true);
                    localStorage.setItem('has-shown-detection-prompt', 'true');
                  }
          },
          (error: string) => {
            console.warn('Language detection failed:', error);
            setDetectedLanguage('auto');
          }
        );
      } finally {
        setIsDetecting(false);
      }
    }, debounceTime);

    // 清理函数
    return () => {
      clearTimeout(timeoutId);
      detectionService.cancelDetection();
    };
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
      } else if (translationMethod === 'bing') {
        results = await translationService.translateTextBing(inputText, selectedLanguages, actualSourceLanguage);
      }
      
      setTranslationResults(results);
      
      // 显示成功提示
      const successCount = results.filter(r => !r.error).length;
      const failCount = results.filter(r => r.error).length;
      
      if (successCount > 0) {
        if (failCount === 0) {
          notificationService.showTranslationSuccess(successCount);
        } else {
          notificationService.showTranslationPartial(successCount, failCount);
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

  const handleMethodChange = (newMethod: 'google' | 'proxy' | 'ai' | 'bing') => {
    setTranslationMethod(newMethod);
    // 保存用户选择的翻译方法到localStorage
    localStorage.setItem('default-translation-method', newMethod);
    setProxyWarning(null);
    
    // 显示切换提示
    if (newMethod === 'google') {
      notificationService.show('⚠️ 已切换到谷歌翻译\n注意：英文句号 "." 可能会异常转换为中文句号 "。"', 'warning', {
        duration: 4000,
        icon: '🚀'
      });
    } else if (newMethod === 'proxy') {
      notificationService.show('✓ 已切换到备用翻译服务\n无需代理，标点符号处理更准确', 'success', {
        duration: 3000,
        icon: '🔄'
      });
    } else if (newMethod === 'ai') {
      notificationService.show('🤖 已切换到AI翻译服务\n使用硅基流动API，翻译质量更高', 'success', {
        duration: 3000,
        icon: '🤖'
      });
    } else if (newMethod === 'bing') {
      notificationService.show('🔍 已切换到Bing翻译\nMyMemory翻译服务，免费稳定', 'success', {
        duration: 3000,
        icon: '🔍'
      });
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
    notificationService.show('✓ AI配置已保存', 'success', {
      duration: 2000,
      icon: '🤖'
    });
  };

  const handleAIModelChange = (model: AIModelConfig) => {
    setCurrentAIModel(model);
    
    // 更新AI配置
    const modelConfig = aiModelService.getModelConfig();
    setAiConfig(prev => ({
      ...prev,
      ...modelConfig
    }));
    
    // 更新翻译服务配置
    translationService.updateAIConfig(modelConfig);
  };

  const handleShowDetectionPromptChange = (show: boolean) => {
    setShowDetectionPrompt(show);
    localStorage.setItem('show-detection-prompt', show.toString());
  };

  const handleShowGoogleWarningChange = (show: boolean) => {
    setShowGoogleWarning(show);
    localStorage.setItem('show-google-warning', show.toString());
  };

  const handleTestAIConnection = async () => {
    try {
      const result = await translationService.testAIConnection();
      if (result.success) {
        notificationService.show(result.message, 'success', {
          duration: 3000,
          icon: '✅'
        });
      } else {
        notificationService.show(result.message, 'error', {
          duration: 4000,
          icon: '❌'
        });
      }
    } catch (error) {
      notificationService.show('测试连接失败', 'error', {
        duration: 3000,
        icon: '❌'
      });
    }
  };


  // 处理检测结果反馈
  const handleDetectionFeedback = (accepted: boolean) => {
    const languageName = detectionService.getLanguageDisplayName(detectedLanguageResult);
    notificationService.showDetectionFeedback(accepted, languageName);
    setShowDetectionFeedback(false);
  };

  // 切换检测方式
  const handleDetectionMethodChange = (method: DetectionMethod) => {
    setDetectionMethod(method);
    localStorage.setItem('detection-method', method);
    notificationService.showDetectionMethodChange(method);
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('translation-history');
    notificationService.show('✓ 已清空翻译历史', 'success', {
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
                translationMethod === 'bing' ? 'Bing翻译' :
                `AI翻译${currentAIModel ? ` (${currentAIModel.name})` : ''}`
              }
              {translationMethod === 'proxy' && (
                <span style={{ color: '#28a745', marginLeft: '5px' }}>✓ 推荐</span>
              )}
              {translationMethod === 'ai' && (
                <span style={{ color: '#007bff', marginLeft: '5px' }}>🤖 AI</span>
              )}
              {translationMethod === 'bing' && (
                <span style={{ color: '#0078d4', marginLeft: '5px' }}>🔍 新增</span>
              )}
            </StatItem>
          </Stats>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <TranslationMethodSelector
              currentMethod={translationMethod}
              onMethodChange={handleMethodChange}
            />
            <SettingsButton onClick={toggleHistory}>
              <FaHistory />
              {showHistory ? '隐藏历史' : '查看历史'}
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
                  <SwitchButton onClick={() => handleMethodChange('proxy')}>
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
        onModelChange={handleAIModelChange}
      />

      <HistoryModal
        isOpen={showHistory}
        onClose={() => setShowHistory(false)}
        history={history}
        onClearHistory={clearHistory}
        onLoadHistoryItem={handleLoadHistoryItem}
      />

      <ConfigModal
        isOpen={showConfig}
        onClose={() => setShowConfig(false)}
        translationMethod={translationMethod}
        onTranslationMethodChange={handleMethodChange}
        detectionMethod={detectionMethod}
        onDetectionMethodChange={handleDetectionMethodChange}
        showDetectionPrompt={showDetectionPrompt}
        onShowDetectionPromptChange={handleShowDetectionPromptChange}
        showGoogleWarning={showGoogleWarning}
        onShowGoogleWarningChange={handleShowGoogleWarningChange}
      />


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
        reverseOrder={false}
        gutter={8}
        containerClassName=""
        containerStyle={{}}
        toastOptions={{
          duration: 3000,
          style: {
            background: '#363636',
            color: '#fff',
            borderRadius: '12px',
            fontSize: '14px',
            maxWidth: '400px',
            padding: '12px 16px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            border: '1px solid rgba(255, 255, 255, 0.1)'
          },
          success: {
            style: {
              background: '#10b981',
              color: '#fff'
            },
            iconTheme: {
              primary: '#fff',
              secondary: '#10b981'
            }
          },
          error: {
            style: {
              background: '#ef4444',
              color: '#fff'
            },
            iconTheme: {
              primary: '#fff',
              secondary: '#ef4444'
            }
          },
          loading: {
            style: {
              background: '#3b82f6',
              color: '#fff'
            },
            iconTheme: {
              primary: '#fff',
              secondary: '#3b82f6'
            }
          }
        }}
      />
    </AppContainer>
  );
}

export default App;
