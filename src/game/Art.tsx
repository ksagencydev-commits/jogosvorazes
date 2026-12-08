import Svg, { Circle, Ellipse, G, Path, Polygon, Rect, Line } from 'react-native-svg';
import type { Item } from './catalog';

export function Jewel({ kind, size=22 }: {kind:'gold'|'gems'|'xp'|'flame'|'medal';size?:number}) {
  return <Svg width={size} height={size} viewBox="0 0 48 48">
    {kind==='gold' ? <G><Circle cx="24" cy="25" r="21" fill="#DA8D0F"/><Circle cx="24" cy="22" r="20" fill="#FFD347"/>
      <Circle cx="24" cy="22" r="15" fill="#FFAF21" stroke="#FFF19D" strokeWidth="2"/>
      <Path d="m24 10 3.5 7 8 1-6 5.6 1.5 8-7-4-7 4 1.5-8-6-5.6 8-1z" fill="#FFF096"/></G>
      : kind==='gems' ? <G><Polygon points="12,6 36,6 47,19 24,45 1,19" fill="#199DD9"/>
      <Polygon points="12,6 36,6 47,19 1,19" fill="#65E7F7"/><Polygon points="12,6 18,19 1,19" fill="#30C4ED"/>
      <Polygon points="18,19 33,19 24,45" fill="#20BDEC"/><Polygon points="36,6 33,19 47,19" fill="#33C9ED"/></G>
      : kind==='flame' ? <G><Path d="M23 1c0 10-15 16-17 29-1 11 6 16 17 16 12 0 20-8 19-19-1-10-11-17-19-26Z" fill="#FF8C32"/>
      <Path d="M24 20c-1 6-10 11-9 18 1 5 5 7 9 7 7 0 11-5 9-11-2-5-5-7-9-14Z" fill="#FFD76A"/></G>
      : kind==='medal' ? <G><Path d="m11 25-4 20 11-5 6 6 3-18m7-3 7 20-11-5-6 6-3-18" fill="#9549C2"/>
      <Circle cx="24" cy="19" r="16" fill="#9B55C5" stroke="#EAC9FA" strokeWidth="3"/>
      <Path d="m24 8 3 7 7.5 1-5.5 5 1.5 7-6.5-3.8-6.5 3.8 1.5-7-5.5-5 7.5-1Z" fill="#FFDA63"/></G>
      : <Path d="M28 2 7 26h15l-2 20 22-26H27Z" fill="#FFBA26" stroke="#D98A13" strokeWidth="2" strokeLinejoin="round"/>}
  </Svg>;
}

export function ChestArt({ open=false, tint='#69349B' }: {open?:boolean;tint?:string}) {
  return <Svg width="100%" height="100%" viewBox="0 0 140 112">
    <Ellipse cx="70" cy="100" rx="55" ry="9" fill="#30163F" opacity=".16"/>
    <Rect x="17" y="46" width="106" height="52" rx="12" fill={tint} stroke="#FFB72B" strokeWidth="6"/>
    <Path d={open ? 'M17 47 33 14h71l19 33Z' : 'M17 50V38q0-22 24-22h58q24 0 24 22v12Z'} fill={tint} stroke="#FFD35D" strokeWidth="6" strokeLinejoin="round"/>
    <Path d="M39 19v77m62-77v77" stroke="#FFBC37" strokeWidth="9"/>
    <Rect x="60" y="45" width="22" height="22" rx="5" fill="#FFCF52"/><Circle cx="71" cy="55" r="4" fill="#774118"/>
    {open && <Path d="M70 6v16m-17-5 7 8m26-8-7 8" stroke="#FFF2A3" strokeWidth="4" strokeLinecap="round"/>}
  </Svg>;
}

export function ItemArt({ item }: {item:Item}) {
  const fill=item.color;
  return <Svg width="100%" height="100%" viewBox="0 0 120 100">
    <Ellipse cx="60" cy="89" rx="32" ry="7" fill="#30163F" opacity=".13"/>
    {item.category==='Capas' ? <G>
      <Rect x="32" y="12" width="55" height="77" rx="6" fill="#443154"/>
      <Rect x="38" y="12" width="49" height="71" rx="5" fill={fill} stroke="#FFE3A4" strokeWidth="2"/>
      {item.id==='botanical' ? <Path d="M53 66q38-27 17-43-18 0-13 17-16-14-17 3 0 12 13 23Z" fill="#DBEDAE"/>
        : item.id==='royal' ? <Path d="m46 35 9 9 6-15 8 15 11-9-6 25H51Z" fill="#FFE295"/>
        : <Path d="M73 29c-24 0-30 33-7 39 11 3 16-5 17-10-19 4-26-14-10-29Z" fill="#FFE295"/>}
      {item.id==='galactic' && <Ellipse cx="63" cy="51" rx="22" ry="9" rotation="-30" origin="63, 51" fill="none" stroke="#FFAFE0" strokeWidth="3"/>}
    </G> : item.id==='plant' ? <G><Path d="M59 62Q31 49 38 25q25 3 24 25 4-29 24-33 8 23-22 44" fill={fill}/>
      <Path d="M45 57h31l-5 29H51Z" fill="#F2A188"/></G>
      : item.id==='lamp' ? <G><Path d="M61 80V58l15-19-15-15" stroke={fill} strokeWidth="8" fill="none"/>
      <Path d="m37 20 23-7 16 24-35 11Z" fill={fill}/><Ellipse cx="62" cy="83" rx="22" ry="4" fill="#9D7041"/></G>
      : item.id==='chair' ? <G><Rect x="32" y="29" width="59" height="48" rx="17" fill={fill}/>
      <Rect x="25" y="55" width="73" height="25" rx="10" fill="#F1A4C8"/><Path d="M36 79v10m51-10v10" stroke="#693F68" strokeWidth="5"/></G>
      : item.id==='shelf' ? <G><Rect x="24" y="16" width="72" height="70" rx="7" fill={fill}/>
      <Path d="M30 39h59M30 63h59" stroke="#482C63" strokeWidth="5"/>
      <Path d="M38 34V23m10 11V22m10 11V24m12 33V46m11 11V44M40 80V69m11 11V69" stroke="#FFE39A" strokeWidth="7"/></G>
      : item.id==='glasses' ? <G><Circle cx="40" cy="51" r="16" stroke={fill} strokeWidth="5" fill="#DFF4FF"/>
      <Circle cx="80" cy="51" r="16" stroke={fill} strokeWidth="5" fill="#DFF4FF"/><Line x1="56" x2="64" y1="48" y2="48" stroke={fill} strokeWidth="5"/></G>
      : item.id==='crown'||item.id==='explorer' ? <Path d="m28 31 16 12 15-22 15 22 18-12-7 38H35Z" fill={fill} stroke="#7D4A49" strokeWidth="3"/>
      : <G><Rect x="29" y="22" width="62" height="57" rx="17" fill={fill}/>
      <Path d="m60 32 6 11 13 2-9 9 2 12-12-6-12 6 2-12-9-9 13-2Z" fill="#FFF0BD"/></G>}
  </Svg>;
}
