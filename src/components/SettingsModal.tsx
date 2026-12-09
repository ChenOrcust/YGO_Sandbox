import { useState } from 'react';
import { useSandbox } from '../store/useSandbox';
import type { AppSettings, ImageSource } from '../types';

export interface SettingsModalProps {
  onClose: () => void;
}

const SETTINGS_KEY = 'ygo-sandbox-settings';

export function SettingsModal({ onClose }: SettingsModalProps) {
  const imageSource = useSandbox((s) => s.imageSource);
  const gameDirectory = useSandbox((s) => s.gameDirectory);
  const gameName = useSandbox((s) => s.gameName);
  const setImageSource = useSandbox((s) => s.setImageSource);
  const setGameDirectory = useSandbox((s) => s.setGameDirectory);
  const setGameName = useSandbox((s) => s.setGameName);

  const [source, setSource] = useState<ImageSource>(imageSource);
  const [directory, setDirectory] = useState(gameDirectory);
  const [name, setName] = useState(gameName);

  const chooseDirectory = async () => {
    if (!window.sandboxAPI?.chooseDirectory) return;
    const result = await window.sandboxAPI.chooseDirectory(directory);
    if (result.ok && result.filePath) setDirectory(result.filePath);
  };

  const handleSave = async () => {
    const settings: AppSettings = {
      imageSource: source,
      gameDirectory: directory.trim(),
      gameName: name.trim() || 'ygopro2',
    };
    setImageSource(settings.imageSource);
    setGameDirectory(settings.gameDirectory);
    setGameName(settings.gameName);
    if (window.sandboxAPI?.saveSettings) {
      await window.sandboxAPI.saveSettings(settings);
    } else {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    }
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="settings-modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">卡图来源设置</div>
          <button onClick={onClose}>关闭</button>
        </div>
        <div className="settings-body">
          <div className="settings-field">
            <label>卡图来源</label>
            <select
              value={source}
              onChange={(event) => setSource(event.target.value as ImageSource)}
            >
              <option value="remote">远程图库（YGOPRODeck）</option>
              <option value="local">本地游戏目录（YGOPro / YGOPro2）</option>
            </select>
          </div>
          <div className="settings-field">
            <label>游戏软件</label>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="ygopro2 / ygopro"
            />
          </div>
          <div className="settings-field">
            <label>游戏目录或卡图目录</label>
            <div className="settings-directory">
              <input
                value={directory}
                onChange={(event) => setDirectory(event.target.value)}
                placeholder="例如 E:\MyCardLibrary\ygopro2"
              />
              <button onClick={() => void chooseDirectory()} disabled={!window.sandboxAPI?.chooseDirectory}>
                选择目录
              </button>
            </div>
          </div>
          <div className="settings-hint">
            本地模式会依次查找：游戏目录\picture\card、游戏目录\pics、游戏目录\picture、游戏目录\expansions\pics、游戏目录本身。
            如果指向 YGOPro2 根目录，会自动读取 expansions 里的先行卡资料和卡图。
            会按异画 ID、卡组 ID、原版 ID 依次尝试 .jpg / .png / .jpeg / .webp / .gif。
            该目录只保存在本机设置中，不会写入沙盘 JSON，方便在另一台电脑分享。
          </div>
          <div className="modal-actions">
            <button onClick={onClose}>取消</button>
            <button className="primary" onClick={() => void handleSave()}>保存设置</button>
          </div>
        </div>
      </div>
    </div>
  );
}
