import { useEffect, useRef, useState } from 'react';
import { useSandbox } from '../store/useSandbox';
import type { AppSettings, BoardTheme, ImageSource } from '../types';
import kenneyPreview from '../assets/kenney-scifi/preview.png';
import fantasyPanel from '../assets/vinish-fantasy/panel@2x.png';
import ironMat from '../assets/boards/iron-mat.png';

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
  const boardTheme = useSandbox((s) => s.boardTheme);
  const boardBackground = useSandbox((s) => s.boardBackground);
  const setBoardAppearance = useSandbox((s) => s.setBoardAppearance);

  const [source, setSource] = useState<ImageSource>(imageSource);
  const [directory, setDirectory] = useState(gameDirectory);
  const [name, setName] = useState(gameName);
  const [theme, setTheme] = useState<BoardTheme>(boardTheme);
  const [background, setBackground] = useState(boardBackground);
  const [backgroundLoading, setBackgroundLoading] = useState(false);
  const initialAppearance = useRef({ theme: boardTheme, background: boardBackground });
  const savedAppearance = useRef(false);

  useEffect(() => () => {
    if (!savedAppearance.current) {
      const original = initialAppearance.current;
      useSandbox.getState().setBoardAppearance(original.theme, original.background);
    }
  }, []);

  const previewTheme = (next: BoardTheme, image = background) => {
    setTheme(next);
    if (next !== 'custom' || image) setBoardAppearance(next, image);
  };

  const chooseBackground = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 2 * 1024 * 1024) {
      alert('请选择不超过 2 MB 的图片文件。');
      return;
    }
    setBackgroundLoading(true);
    const reader = new FileReader();
    reader.onload = () => { const image = String(reader.result); setBackground(image); previewTheme('custom', image); setBackgroundLoading(false); };
    reader.onerror = () => { setBackgroundLoading(false); alert('读取背景图片失败。'); };
    reader.readAsDataURL(file);
  };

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
      boardTheme: theme,
      boardBackground: background,
    };
    if (theme === 'custom' && !background) { alert('请先选择自定义背景图片。'); return; }
    try {
      if (window.sandboxAPI?.saveSettings) {
        const result = await window.sandboxAPI.saveSettings(settings);
        if (!result.ok) throw new Error(result.error ?? '保存失败');
      } else {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      }
    } catch (error) {
      alert(`保存设置失败：${String(error)}`);
      return;
    }
    setImageSource(settings.imageSource);
    setGameDirectory(settings.gameDirectory);
    setGameName(settings.gameName);
    savedAppearance.current = true;
    setBoardAppearance(theme, background);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="settings-modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">界面与卡图设置</div>
          <button onClick={onClose}>关闭</button>
        </div>
        <div className="settings-body">
          <div className="settings-field">
            <label htmlFor="board-theme">场地风格（选择后即时预览，保存设置后生效）</label>
            <select id="board-theme" value={theme} onChange={(event) => previewTheme(event.target.value as BoardTheme)}>
              <option value="kenney-scifi">Kenney Sci-Fi · 科幻</option>
              <option value="vinish-fantasy">Fantasy UI · 木纹羊皮纸</option>
              <option value="annomotion-dark">Dark Fantasy · 黑铁</option>
              <option value="custom">自定义背景</option>
            </select>
            {theme === 'kenney-scifi' && <img className="board-background-preview" src={kenneyPreview} alt="Kenney Sci-Fi 素材包预览" />}
            {theme === 'vinish-fantasy' && <img className="board-background-preview fantasy-preview" src={fantasyPanel} alt="Fantasy UI Kit 面板素材预览" />}
            {theme === 'annomotion-dark' && <img className="board-background-preview" src={ironMat} alt="黑铁场地底图预览" />}
          </div>
          <div className="settings-field">
            <label>自定义场地背景（图片不超过 2 MB）</label>
            <input type="file" accept="image/*" onChange={(event) => { chooseBackground(event.target.files?.[0]); event.target.value = ''; }} />
            {background && <><img className="board-background-preview" src={background} alt="自定义场地背景预览" /><button onClick={() => { setBackground(''); if (theme === 'custom') previewTheme('annomotion-dark', ''); }}>移除背景</button></>}
            <span className="muted">背景保存在本机设置中，不会写入沙盘文件。</span>
          </div>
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
          <div className="settings-hint">Fantasy UI Kit 由 vinish.dev 制作，采用 CC BY 4.0；本项目使用原素材的九宫格缩放，并配合深色界面。来源：https://vinish.dev/free-2d-game-assets/fantasy-ui；许可：https://creativecommons.org/licenses/by/4.0/。Dark Fantasy UI & HUD Kit 由 AnnoMotion 制作，采用 CC0 1.0；来源：https://annomotion.studio/packs/dark-fantasy-ui-hud-kit。</div>
          <div className="modal-actions">
            <button onClick={onClose}>取消</button>
            <button className="primary" onClick={() => void handleSave()} disabled={backgroundLoading}>保存设置</button>
          </div>
        </div>
      </div>
    </div>
  );
}
