import React, { useState } from 'react';
import { Modal, Text, TouchableOpacity, View } from 'react-native';
import { useAppTheme } from '../context/themeContext';
import { Button } from './ui';
import { fmtDate } from '../utils/format';

export function AttendanceCalendar({date, max, select, disabled}: {date:string; max:string; select:(day:string)=>void; disabled:boolean}) {
  const {colors:c}=useAppTheme();
  const [open,setOpen]=useState(false);
  const [month,setMonth]=useState(new Date(date+'T12:00:00'));
  const year=month.getFullYear(), index=month.getMonth();
  const prefix=year+'-'+String(index+1).padStart(2,'0');
  const first=new Date(year,index,1).getDay(), count=new Date(year,index+1,0).getDate();
  const shift=(n:number)=>setMonth(new Date(year,index+n,1));
  return <>
    <Button title={fmtDate(date)} icon="calendar-outline" variant="outline" disabled={disabled} onPress={()=>{setMonth(new Date(date+'T12:00:00'));setOpen(true)}}/>
    <Modal transparent visible={open} animationType="fade" onRequestClose={()=>setOpen(false)}>
      <View style={{flex:1,justifyContent:'center',alignItems:'center',padding:16,backgroundColor:'rgba(0,0,0,.45)'}}>
        <View style={{width:'100%',maxWidth:400,padding:12,gap:8,backgroundColor:c.cardSolid,borderRadius:16}}>
          <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
            <Button small title="−1 yr" variant="outline" onPress={()=>shift(-12)}/>
            <Text style={{color:c.text,fontWeight:'700'}}>{month.toLocaleDateString('en-IN',{month:'long',year:'numeric'})}</Text>
            <Button small title="+1 yr" variant="outline" disabled={String(year+1)+prefix.slice(4)>max.slice(0,7)} onPress={()=>shift(12)}/>
          </View>
          <View style={{flexDirection:'row',justifyContent:'space-between'}}>
            <Button small variant="ghost" title="Previous month" onPress={()=>shift(-1)}/>
            <Button small variant="ghost" title="Next month" disabled={prefix>=max.slice(0,7)} onPress={()=>shift(1)}/>
          </View>
          <View style={{flexDirection:'row'}}>{['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=><Text key={d} style={{flex:1,color:c.subtext,textAlign:'center'}}>{d}</Text>)}</View>
          {Array.from({length:Math.ceil((first+count)/7)},(_,week)=><View key={week} style={{flexDirection:'row'}}>
            {Array.from({length:7},(_,col)=>{
              const n=week*7+col-first+1, value=prefix+'-'+String(n).padStart(2,'0');
              if(n<1||n>count)return <View key={col} style={{flex:1}}/>;
              return <TouchableOpacity key={col} accessibilityRole="button" accessibilityLabel={fmtDate(value)} accessibilityState={{selected:value===date,disabled:value>max}}
                disabled={value>max} onPress={()=>{setOpen(false);select(value)}}
                style={{flex:1,minHeight:38,borderRadius:8,alignItems:'center',justifyContent:'center',backgroundColor:value===date?c.accentSoft:'transparent'}}>
                <Text style={{color:value>max?c.muted:c.text,fontWeight:value===date?'800':'400'}}>{n}</Text>
              </TouchableOpacity>
            })}
          </View>)}
          <Button small variant="outline" title="Close" onPress={()=>setOpen(false)}/>
        </View>
      </View>
    </Modal>
  </>;
}
