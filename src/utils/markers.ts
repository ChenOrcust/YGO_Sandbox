import star from '../assets/kenney-ui/marker-star.png';
import check from '../assets/kenney-ui/marker-check.png';
import cross from '../assets/kenney-ui/marker-cross.png';
import circle from '../assets/kenney-ui/marker-circle.png';
import square from '../assets/kenney-ui/marker-square.png';
import flame from '../assets/game-icons/flame-spin.svg';
import water from '../assets/game-icons/wave-crest.svg';
import wind from '../assets/game-icons/whirlwind.svg';
import earth from '../assets/game-icons/stone-block.svg';
import light from '../assets/game-icons/sun.svg';
import dark from '../assets/game-icons/moon.svg';
import lightning from '../assets/game-icons/focused-lightning.svg';

export const MARKERS: { id: string; name: string; url: string; color?: string }[] = [
  { id: 'flame', name: '火焰', url: flame, color: '#b63e2c' },
  { id: 'water', name: '水流', url: water, color: '#257fa5' },
  { id: 'wind', name: '旋风', url: wind, color: '#3b826e' },
  { id: 'earth', name: '岩石', url: earth, color: '#967342' },
  { id: 'light', name: '光芒', url: light, color: '#b28a31' },
  { id: 'dark', name: '月影', url: dark, color: '#604d86' },
  { id: 'lightning', name: '闪电', url: lightning, color: '#9e7228' },
  { id: 'star', name: '星形', url: star },
  { id: 'check', name: '勾选', url: check },
  { id: 'cross', name: '叉号', url: cross },
  { id: 'circle', name: '圆形', url: circle },
  { id: 'square', name: '方形', url: square },
];
