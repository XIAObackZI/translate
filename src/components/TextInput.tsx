import React, { useState, useRef } from 'react';
import styled from 'styled-components';
import { FaUpload, FaTimes, FaMicrophone, FaStop } from 'react-icons/fa';
import { SourceLanguageSelector } from './SourceLanguageSelector';

interface TextInputProps {
  text: string;
  onTextChange: (text: string) => void;
  onTranslate: () => void;
  isLoading: boolean;
  selectedLanguagesCount: number;
  sourceLanguage: string;
  onSourceLanguageChange: (languageCode: string) => void;
  detectedLanguage?: string;
  isDetecting?: boolean;
}

const Container = styled.div`
  margin-bottom: 20px;
`;

const Title = styled.h3`
  margin: 0 0 15px 0;
  color: #333;
  font-size: 18px;
`;

const InputContainer = styled.div`
  position: relative;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  background: white;
  transition: border-color 0.3s;

  &:focus-within {
    border-color: #2196f3;
  }
`;

const TextArea = styled.textarea`
  width: 100%;
  min-height: 120px;
  padding: 15px;
  border: none;
  outline: none;
  resize: vertical;
  font-size: 16px;
  line-height: 1.5;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
  border-radius: 8px;
  box-sizing: border-box;

  &::placeholder {
    color: #999;
  }
`;

const BottomBar = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 15px;
  background: #f8f9fa;
  border-top: 1px solid #e9ecef;
  border-radius: 0 0 6px 6px;
  flex-wrap: wrap;
  gap: 10px;
`;

const LeftActions = styled.div`
  display: flex;
  gap: 10px;
  align-items: center;
`;

const RightActions = styled.div`
  display: flex;
  gap: 10px;
  align-items: center;
`;

const ActionButton = styled.button`
  padding: 8px 12px;
  border: 1px solid #ddd;
  background: white;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s;

  &:hover:not(:disabled) {
    background: #f0f0f0;
    border-color: #ccc;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  &.danger {
    color: #d32f2f;
    border-color: #d32f2f;

    &:hover:not(:disabled) {
      background: #ffebee;
    }
  }
`;

const TranslateButton = styled.button`
  padding: 10px 20px;
  background: #2196f3;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 16px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.3s;
  min-width: 120px;
  justify-content: center;

  &:hover:not(:disabled) {
    background: #1976d2;
    transform: translateY(-1px);
    box-shadow: 0 4px 8px rgba(33, 150, 243, 0.3);
  }

  &:disabled {
    background: #ccc;
    cursor: not-allowed;
    transform: none;
    box-shadow: none;
  }
`;

const CharCounter = styled.span`
  font-size: 12px;
  color: #666;
  white-space: nowrap;
`;

const HiddenFileInput = styled.input`
  display: none;
`;

const StatusMessage = styled.div`
  margin-top: 10px;
  padding: 8px 12px;
  border-radius: 4px;
  font-size: 14px;

  &.warning {
    background: #fff3cd;
    color: #856404;
    border: 1px solid #ffeaa7;
  }

  &.info {
    background: #d1ecf1;
    color: #0c5460;
    border: 1px solid #bee5eb;
  }

  &.detecting {
    background: #e3f2fd;
    color: #1565c0;
    border: 1px solid #bbdefb;
  }

  &.detected {
    background: #e8f5e8;
    color: #2e7d32;
    border: 1px solid #c8e6c9;
  }
`;

export const TextInput: React.FC<TextInputProps> = ({
  text,
  onTextChange,
  onTranslate,
  isLoading,
  selectedLanguagesCount,
  sourceLanguage,
  onSourceLanguageChange,
  detectedLanguage,
  isDetecting
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'text/plain') {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        onTextChange(content);
      };
      reader.readAsText(file);
    } else {
      alert('请选择文本文件 (.txt)');
    }
    // 重置文件input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClearText = () => {
    onTextChange('');
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const audioChunks: Blob[] = [];

      recorder.ondataavailable = (event) => {
        audioChunks.push(event.data);
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
        // 这里可以添加语音转文字的逻辑
        console.log('录音完成', audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
    } catch (error) {
      console.error('无法访问麦克风:', error);
      alert('无法访问麦克风，请检查权限设置');
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.stop();
      setIsRecording(false);
      setMediaRecorder(null);
    }
  };

  const canTranslate = text.trim().length > 0 && selectedLanguagesCount > 0 && !isLoading;
  const characterCount = text.length;
  const maxCharacters = 5000;

  return (
    <Container>
      <Title>输入要翻译的文本</Title>
      <InputContainer>
        <TextArea
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          placeholder="在这里输入要翻译的文本..."
          maxLength={maxCharacters}
        />
        <BottomBar>
          <LeftActions>
            <SourceLanguageSelector
              selectedLanguage={sourceLanguage}
              onLanguageChange={onSourceLanguageChange}
            />
            <ActionButton onClick={() => fileInputRef.current?.click()}>
              <FaUpload />
              上传文件
            </ActionButton>
            <ActionButton 
              className="danger" 
              onClick={handleClearText}
              disabled={text.length === 0}
            >
              <FaTimes />
              清空
            </ActionButton>
            <ActionButton
              onClick={isRecording ? stopRecording : startRecording}
              disabled={isLoading}
            >
              {isRecording ? <FaStop /> : <FaMicrophone />}
              {isRecording ? '停止录音' : '语音输入'}
            </ActionButton>
          </LeftActions>
          
          <RightActions>
            <CharCounter>
              {characterCount} / {maxCharacters}
            </CharCounter>
            <TranslateButton
              onClick={onTranslate}
              disabled={!canTranslate}
            >
              {isLoading ? '翻译中...' : '开始翻译'}
            </TranslateButton>
          </RightActions>
        </BottomBar>
      </InputContainer>

      <HiddenFileInput
        ref={fileInputRef}
        type="file"
        accept=".txt"
        onChange={handleFileUpload}
      />

      {characterCount > maxCharacters * 0.9 && (
        <StatusMessage className="warning">
          文本长度接近限制，可能影响翻译质量
        </StatusMessage>
      )}

      {selectedLanguagesCount === 0 && text.length > 0 && (
        <StatusMessage className="info">
          请至少选择一种目标语言
        </StatusMessage>
      )}

      {isDetecting && text.length > 0 && (
        <StatusMessage className="detecting">
          🔍 正在检测语言... (请稍等)
        </StatusMessage>
      )}

      {detectedLanguage && detectedLanguage !== 'auto' && !isDetecting && text.length > 0 && (
        <StatusMessage className="detected">
          ✓ 检测到语言: {detectedLanguage} {detectedLanguage === 'zh-cn' ? '(简体中文)' : 
                                          detectedLanguage === 'zh-tw' ? '(繁体中文)' : 
                                          detectedLanguage === 'en' ? '(英语)' : 
                                          detectedLanguage === 'ja' ? '(日语)' : 
                                          detectedLanguage === 'ko' ? '(韩语)' : ''}
        </StatusMessage>
      )}
    </Container>
  );
};