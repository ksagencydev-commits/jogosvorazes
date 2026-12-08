import { useOptionalReading } from '../reading/context';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

export function Mascot({ pose = 'reading' }: { pose?: 'reading' | 'arena' | 'cheer' | 'clock' }) {
  const arena = pose === 'arena';
  const equipped=useOptionalReading()?.data.game.equipped ?? [];
  const head=equipped.find((x) => x.slot==='head')?.item;
  const face=equipped.some((x) => x.item==='glasses');
  const body=equipped.find((x) => x.slot==='body')?.item;
  const backpack=equipped.some((x) => x.item==='backpack');
  return (
    <Svg width="100%" height="100%" viewBox="0 0 200 184" accessibilityLabel={arena ? "Letrinho com escudo da Arena" : "Letrinho, um livro roxo lendo um livro amarelo"}>
      <Ellipse cx="103" cy="170" rx="67" ry="9" fill="#C4A0E8" opacity=".38" />
      {backpack && <Rect x="127" y="75" width="49" height="69" rx="17" fill="#DB941D" />}
      <G transform="rotate(-10 99 96)">
        <Ellipse cx="77" cy="151" rx="15" ry="17" fill="#FFAA19" />
        <Ellipse cx="127" cy="151" rx="15" ry="17" fill="#FFAA19" />
        <Rect x="36" y="23" width="121" height="125" rx="27" fill="#69349B" />
        <Rect x="45" y="31" width="112" height="31" rx="14" fill="#FFF0D6" />
        <Path d="M52 43H148" stroke="#EDCFA6" strokeWidth="2" />
        <Rect x="49" y="47" width="117" height="98" rx="22" fill="#9954C6" />
        <Path d="M75 27q-7-6 1-8h24q8 0 9 8v32l-13-7-13 10V35q0-7-8-8" fill="#FFBF32" />
        <Path d="M143 56l4 8 8 4-8 3-4 9-3-9-8-3 8-4z" fill="#FFF0D6" />
        <Ellipse cx="82" cy="91" rx="15" ry="21" fill="#FFFCF3" />
        <Ellipse cx="87" cy="95" rx="8" ry="12" fill="#30163F" />
        <Path d="M115 93q10-16 22 0" stroke="#30163F" strokeWidth="5" strokeLinecap="round" fill="none" />
        <Ellipse cx="73" cy="112" rx="10" ry="6" fill="#F17AA6" />
        <Ellipse cx="141" cy="110" rx="10" ry="6" fill="#F17AA6" />
        <Path d="M96 104q9-7 19 0-3 16-11 15-7-1-8-15" fill="#FFBF32" />
        <Path d="M99 106l13 1q-6 13-13-1" fill="#30163F" />
        {face && <G stroke="#42205D" strokeWidth="4" fill="none"><Circle cx="82" cy="91" r="19"/><Circle cx="126" cy="92" r="17"/><Path d="M101 91h8"/></G>}
        {head==='crown' && <Path d="m88 24-4-17 10 6 10-11 10 12 12-7-4 18Z" fill="#FFD349" stroke="#E39E24" strokeWidth="2"/>}
        {head==='explorer' && <Path d="M76 31h57v-6l-13-4-5-14H94l-7 15-11 4Z" fill="#699966" stroke="#426B49" strokeWidth="2"/>}
      </G>
      {arena ? <G>
        <Path d="M146 124l27-48 7-3 1 9-27 48z" fill="#F5ECFF" stroke="#C4A0E8" strokeWidth="2" />
        <Path d="M145 117l15 9m-8-6-7 13" stroke="#FFBF32" strokeWidth="6" strokeLinecap="round" />
        <Ellipse cx="147" cy="132" rx="10" ry="9" fill="#7739A6" />
        <Path d="M68 110q15 9 29 10v14q0 21-29 35-29-14-29-35v-14q14-1 29-10z"
          fill="#9954C6" stroke="#FFBF32" strokeWidth="6" />
        <Path d="M68 122l4 9 10 1-8 7 2 10-8-5-9 5 2-10-7-7 10-1z" fill="#FFBF32" />
      </G> : <G>
        <Path d="M55 120q27-6 48 10 21-15 50-10l-3 35q-24 0-47 13-23-13-46-13Z" fill="#FFBF32" />
        <Path d="M57 121q24-7 46 9 23-16 48-9l-2 5q-23-2-46 10-22-12-45-10Z" fill="#FFF0D6" />
        <Path d="M103 136v29" stroke="#D99A17" strokeWidth="3" />
        <Ellipse cx="52" cy="136" rx="13" ry="10" fill="#7739A6" />
        <Ellipse cx="155" cy="136" rx="13" ry="10" fill="#7739A6" />
      </G>}
      {body==='scarf' && <Path d="M65 115q39 10 79-5l3 12-12 5 7 23-11 4-12-24q-28 5-58-3Z" fill="#E96D9D"/>}
      {body==='tie' && <Path d="m81 122 18 6 17-9v18l-17-5-18 8Z" fill="#63B8ED"/>}
      {pose==='clock' && <G><Circle cx="152" cy="132" r="27" fill="#FFD056" stroke="#E39225" strokeWidth="5"/>
        <Circle cx="152" cy="132" r="20" fill="#FFF3CF"/><Path d="M152 120v12l8 5" stroke="#603079" strokeWidth="4" fill="none" strokeLinecap="round"/></G>}
      {pose==='cheer' && <Path d="m27 54 4 8 9 1-7 6 2 8-8-4-7 4 1-8-6-6 9-1Z" fill="#FFD252"/>}
      <Path d="M164 31l9-14m0 25 15-7m-13 20 15 2" stroke="#FFBF32" strokeWidth="6" strokeLinecap="round" />
      <Circle cx="28" cy="110" r="3" fill="#FFBF32" />
    </Svg>
  );
}
