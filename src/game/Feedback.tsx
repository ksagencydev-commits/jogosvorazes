import { useEffect, useRef, useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mascot } from '../components/Mascot';
import { Button, Card, Label } from '../components/ui';
import { useReading } from '../reading/context';
import { dayKey, fromDay, periodRange, shiftDay } from '../reading/domain';
import { weekdays } from '../reading/copy';
import { Grid } from '../reading/ui';
import { useAppearance } from '../theme/provider';
import { Jewel } from './Art';
import { levelInfo, milestones, sequence } from './catalog';
import { RewardLine } from './Screens';
import type { Game } from './repository';

type Moment = {kind:'streak'; value:number; event:Game['celebrations'][number]}|{kind:'level';value:number;xp:number};
const sparkPositions = [{left:'10%',top:35},{left:'83%',top:52},{left:'73%',top:173},{left:'18%',top:180},{left:'49%',top:12}] as const;

export function Feedback() {
  const {data,repository,refresh,notice,loading}=useReading();
  const {colors}=useAppearance();
  const reduce=useReducedMotion();
  const [toast,setToast]=useState<{text:string;extra?:Game['wallet']}|null>(null);
  const [moment,setMoment]=useState<Moment|null>(null);
  const deferred=useRef<Moment|null>(null);
  const previous=useRef<Game['wallet']|null>(null);
  const opening=useRef('');
  const wallet=data.game.wallet;
  const pending=data.game.celebrations.find((x) => !x.shown && x.day===dayKey());

  useEffect(() => {
    if(loading) return;
    const old=previous.current;
    previous.current=wallet;
    if(!old) return;
    const delta={gold:wallet.gold-old.gold,gems:wallet.gems-old.gems,xp:wallet.xp-old.xp,level:wallet.level};
    if(delta.gold<=0 && delta.gems<=0 && delta.xp<=0) return;
    const timer=setTimeout(() => setToast({text:'Recompensas recebidas',extra:delta}),30);
    return () => clearTimeout(timer);
  },[loading,wallet]);

  useEffect(() => {
    if(!notice) return;
    const timer=setTimeout(() => setToast((current) => current?.extra ? current : {text:notice.text}),70);
    return () => clearTimeout(timer);
  },[notice]);
  useEffect(() => {
    if(!toast) return;
    const timer=setTimeout(() => setToast(null),2600);
    return () => clearTimeout(timer);
  },[toast]);

  const shownLevel=useRef<number|null>(null);
  useEffect(() => {
    if(loading) return;
    const prior=shownLevel.current;
    shownLevel.current=wallet.level;
    if(prior===null || wallet.level<=prior) return;
    const info:Moment={kind:'level',value:wallet.level,xp:wallet.xp};
    if(moment || pending) deferred.current=info;
    else {
      const timer=setTimeout(() => setMoment(info),170);
      return () => clearTimeout(timer);
    }
  },[loading,wallet.level,wallet.xp,moment,pending]);
  useEffect(() => {
    if(!pending || opening.current===pending.day || moment?.kind==='streak') return;
    opening.current=pending.day;
    void repository.game.dismiss(pending.day).then(async (opened) => {
      if(opened) setMoment({kind:'streak',value:pending.days,event:pending});
      await refresh();
    }).catch(() => { opening.current=''; });
  },[pending,repository,refresh,moment?.kind]);

  function close() {
    setMoment(deferred.current);
    deferred.current=null;
  }
  const eventDay=moment?.kind==='streak' ? moment.event.day : dayKey();
  const [first]=periodRange('weekly',eventDay);
  const next=moment?.kind==='streak' ? milestones.find((m) => m.day>moment.value) : undefined;
  const milestone=moment?.kind==='streak' ? milestones.find((m) => m.day===moment.event.milestone) : undefined;
  const seq=sequence(data,data.game.protections,eventDay);
  const [number,setNumber]=useState<number|null>(null);
  useEffect(() => {
    if(moment?.kind!=='streak' || reduce) return;
    const timer=setTimeout(() => setNumber(moment.value),460);
    return () => clearTimeout(timer);
  },[moment,reduce]);
  return <>
    {toast && !moment && <View pointerEvents="none" accessibilityLiveRegion="polite" style={{position:'absolute',bottom:86,left:12,right:12,alignItems:'center'}}>
      <Animated.View entering={reduce ? undefined : FadeInDown.duration(230)} style={{maxWidth:390,width:'100%',backgroundColor:colors.surface,
        borderWidth:2,borderColor:colors.lavender,borderRadius:20,padding:12,gap:5}}>
        <Label weight="heavy">{toast.text}</Label>{toast.extra && <RewardLine amount={toast.extra} sign/>}
      </Animated.View>
    </View>}
    <Modal visible={!!moment} transparent animationType={reduce?'none':'fade'} onRequestClose={close}>
      <SafeAreaView style={{flex:1,backgroundColor:'#241433EB',justifyContent:'center'}}>
        <ScrollView contentContainerStyle={{flexGrow:1,justifyContent:'center',alignItems:'center',padding:16}}>
          {moment && <Card style={{width:'100%',maxWidth:430,backgroundColor:colors.surface,alignItems:'center',gap:12}}>
            <Label weight="heavy" size={13} style={{color:colors.accent}}>{moment.kind==='streak'?'SEQUÊNCIA DE LEITURA':'SUBIU DE NÍVEL'}</Label>
            <View style={{width:'100%',maxWidth:280,height:210}}>
              {sparkPositions.map((spot,i) => <Animated.View key={i} entering={reduce?undefined:FadeIn.delay(90*i).duration(330)}
                style={{position:'absolute',...spot}}><Jewel size={13+i*2} kind={milestone&&i%2?'medal':'xp'}/></Animated.View>)}
              <Animated.View entering={reduce?undefined:ZoomIn.duration(440)} style={{alignSelf:'center',width:'72%',height:'100%'}}><Mascot pose="cheer"/></Animated.View>
              <Animated.View entering={reduce?undefined:ZoomIn.delay(160).duration(420)} style={{position:'absolute',right:'7%',top:12}}>
                <Jewel kind={moment.kind==='streak'?'flame':'medal'} size={64}/>
              </Animated.View>
            </View>
            <Label size={35} weight="heavy" style={{textAlign:'center'}}>{moment.kind==='streak'
              ? `${reduce || number===moment.value ? moment.value : Math.max(0,moment.value-1)} ${moment.value===1?'dia':'dias'} de leitura!`
              : `Nível ${moment.value}`}</Label>
            <Label style={{textAlign:'center'}}>{moment.kind==='streak'?'Mais um dia na sua história. Continue no seu ritmo.':levelInfo(moment.xp).title}</Label>
            {moment.kind==='streak' && <>
              <Grid>{Array.from({length:7},(_,i) => {
                const day=shiftDay(first,i);
                return <View key={day} style={{alignItems:'center',gap:4,minWidth:27}}>
                  <Label size={11}>{weekdays[fromDay(day).getDay()]}</Label>
                  <Animated.View entering={day===eventDay&&!reduce?ZoomIn.delay(480):undefined} style={{width:24,height:24,borderRadius:12,
                    backgroundColor:seq.days.includes(day)?'#FFE390':colors.lavender,alignItems:'center',justifyContent:'center'}}>
                    <Label size={12} weight="heavy" style={{color:seq.days.includes(day)?'#5E3814':colors.muted}}>{seq.days.includes(day)?'✓':'·'}</Label>
                  </Animated.View>
                </View>;
              })}</Grid>
              <RewardLine amount={moment.event} sign/>
              {milestone && <Label weight="heavy">Marco de {milestone.day} dias · baú disponível</Label>}
              {next && <Label>Próximo marco em {next.day} dias</Label>}
            </>}
            <View style={{width:'100%'}}><Button title="Continuar" onPress={close}/></View>
          </Card>}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  </>;
}
