import { useEffect } from 'react';

export interface NodeMenuProps {
  x: number;
  y: number;
  name: string;
  note: string;
  onNameChange: (name: string) => void;
  onNoteChange: (note: string) => void;
  onClose: () => void;
}

export function NodeMenu({
  x,
  y,
  name,
  note,
  onNameChange,
  onNoteChange,
  onClose,
}: NodeMenuProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="node-menu-backdrop" onMouseDown={onClose}>
      <div
        className="node-menu"
        style={{ left: x, top: y }}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="node-menu-title">节点设置</div>
        <label className="node-menu-label" htmlFor="node-menu-name">节点名称</label>
        <input
          id="node-menu-name"
          autoFocus
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          onKeyDown={(event) => event.key === 'Enter' && onClose()}
        />
        <label className="node-menu-label" htmlFor="node-menu-note">备注</label>
        <textarea
          id="node-menu-note"
          value={note}
          onChange={(event) => onNoteChange(event.target.value)}
          placeholder="输入节点备注…"
          rows={4}
        />
        <button className="accent" onClick={onClose}>完成</button>
      </div>
    </div>
  );
}
