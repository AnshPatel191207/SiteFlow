import React, { useCallback, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../api';
import { NoActiveSite, ScreenHeader, SiteBar } from '../components';
import { useSites } from '../store';
import { Button, Card, ScreenGradient } from '../ui';
import { useAppTheme } from '../themeContext';
import type { MonthlyReport } from '../partners';
import { previewHtml } from '../pdf';
import { showAlert } from '../alerts';

function monthKey(date: Date) {
  return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0');
}
function exportReport(report: MonthlyReport) {
  const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const html=`<!doctype html><html><head><meta charset="utf-8"><style>
    @page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:12px Arial,sans-serif;color:#162536;padding:16px}
    h1{font-size:26px;margin-bottom:4px}h2{font-size:16px;margin:22px 0 6px;break-after:avoid}
    table{border-collapse:collapse;width:100%}thead{display:table-header-group}tr{break-inside:avoid}th,td{text-align:left;padding:6px;border-bottom:1px solid #ced7df;overflow-wrap:anywhere}th{color:#315169}
    </style></head><body><h1>${esc(report.site)}</h1><p>Monthly project report · ${esc(report.month)}</p>
    <table>${report.metrics.map(([k,v])=>`<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>
    ${report.sections.map(s=>`<h2>${esc(s.title)}</h2>${s.rows.length?`<table><thead><tr>${s.columns.map(c=>'<th>'+esc(c)+'</th>').join('')}</tr></thead><tbody>${s.rows.map(r=>'<tr>'+r.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')}</tbody></table>`:'<p>No records.</p>'}`).join('')}</body></html>`;
  return previewHtml(html,`Monthly_Report_${report.site}_${report.month}`,{width:595,height:842});
}
export default function ReportsScreen(){
  const {activeSiteId,activeSite}=useSites();
  return <ScreenGradient><SafeAreaView style={{flex:1}}><ScreenHeader title="Monthly reports" subtitle={activeSite?.name}/><SiteBar/>
    {activeSiteId?<Reports key={activeSiteId} siteId={activeSiteId}/>:<NoActiveSite/>}
  </SafeAreaView></ScreenGradient>;
}
function Reports({siteId}:{siteId:string}){
  const {colors:c}=useAppTheme();
  const [date,setDate]=useState(()=>new Date());
  const [report,setReport]=useState<MonthlyReport|null>(null);
  const [expanded,setExpanded]=useState('');
  const [error,setError]=useState('');
  const [retry,setRetry]=useState(0);
  const month=monthKey(date);
  const current=report?.month===month ? report : null;
  useFocusEffect(useCallback(()=>{
    let active=true;
    setReport(null);setError('');setExpanded('');
    api.monthlyReport(siteId,month).then(result=>{if(active)setReport(result)}).catch(e=>{if(active)setError(String(e))});
    return ()=>{active=false};
  },[siteId,month,retry]));
  const shift=(n:number)=>setDate(d=>new Date(d.getFullYear(),d.getMonth()+n,1));
  return <ScrollView contentContainerStyle={{padding:16,gap:12,paddingBottom:48}}>
    <View style={{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8}}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Previous month" style={{padding:10}} onPress={()=>shift(-1)}><Ionicons name="chevron-back" size={18} color={c.text}/></TouchableOpacity>
      <Text style={{fontSize:18,fontWeight:'700',color:c.text}}>{date.toLocaleDateString('en-IN',{month:'long',year:'numeric'})}</Text>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Next month" disabled={month>=monthKey(new Date())} style={{padding:10}} onPress={()=>shift(1)}><Ionicons name="chevron-forward" size={18} color={month>=monthKey(new Date())?c.muted:c.text}/></TouchableOpacity>
      <View style={{flexGrow:1}}/><Button small icon="document-text-outline" title="Export PDF" disabled={!current} onPress={()=>{if(current)exportReport(current).catch(e=>showAlert('Export failed',String(e)))}}/>
    </View>
    {!current && (error ? <Card><Text style={{color:c.danger}}>{error}</Text><Button title="Retry" onPress={()=>setRetry(r=>r+1)}/></Card>:<Text style={{color:c.subtext}}>Loading report…</Text>)}
    {current && <>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{current.metrics.map(([label,value])=><View key={label} style={{flexGrow:1,flexBasis:145,padding:14,borderRadius:12,backgroundColor:c.cardSolid}}>
        <Text style={{color:c.subtext,fontSize:12}}>{label}</Text><Text style={{color:c.text,fontWeight:'700',fontSize:21}}>{value}</Text>
      </View>)}</View>
      {current.sections.map(s=><Card key={s.title} style={{padding:12,gap:8}}>
        <TouchableOpacity accessibilityRole="button" accessibilityState={{expanded:expanded===s.title}} style={{flexDirection:'row',alignItems:'center',gap:8}} onPress={()=>setExpanded(expanded===s.title?'':s.title)}>
          <Text style={{color:c.text,fontSize:15,fontWeight:'600',flex:1}}>{s.title}</Text><Text style={{color:c.subtext}}>{s.rows.length}</Text>
          <Ionicons name={expanded===s.title?'chevron-up':'chevron-down'} size={16} color={c.subtext}/>
        </TouchableOpacity>
        {expanded===s.title && (!s.rows.length ? <Text style={{color:c.subtext}}>No records.</Text> :
          <ScrollView horizontal><View>{[s.columns,...s.rows].map((r,i)=><View key={i} style={{flexDirection:'row',borderBottomWidth:1,borderColor:c.hairline}}>
            {r.map((v,j)=><Text key={j} style={{width:130,padding:6,color:i?c.text:c.subtext,fontWeight:i?'400':'700'}}>{v}</Text>)}
          </View>)}</View></ScrollView>)}
      </Card>)}
    </>}
  </ScrollView>
}
