import { AccessGuard } from '../components/AccessGuard';
import React, { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { desktopDialog, desktopOverlay, useDesktopLayout } from '../utils/layout';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../services/api';
import { ScreenHeader, SiteBar, NoActiveSite } from '../components/common';
import { useAuth, useSites } from '../context/store';
import { canManageBrokers, canDeleteBroker, canRecordBrokerPayout } from '../utils/permissions';
import { Badge, Button, Card, Empty, Field, ScreenGradient, TextInput } from '../components/ui';
import { useAppTheme } from '../context/themeContext';
import { fmtMoney } from '../utils/format';
import { mobileError } from '../utils/phone';
import { Broker, BrokerAction, brokerTotals, commissionFor } from '../utils/partners';
import { Booking } from '../types';
import { showAlert } from '../utils/alerts';

const row = { flexDirection:'row', alignItems:'center', flexWrap:'wrap', gap:8 } as const;

export default function BrokersScreen() {
  return (
    <AccessGuard screen="Brokers" screenLabel="Brokers">
      <BrokersScreenContent />
    </AccessGuard>
  );
}

function BrokersScreenContent() {
  const {activeSite,activeSiteId} = useSites();
  return <ScreenGradient><SafeAreaView style={{flex:1}}>
    <ScreenHeader title="Brokers" subtitle={activeSite?.name}/><SiteBar/>
    {activeSiteId ? <Partners key={activeSiteId} siteId={activeSiteId}/> : <NoActiveSite/>}
  </SafeAreaView></ScreenGradient>;
}

function Partners({siteId}:{siteId:string}) {
  const { user } = useAuth();
  const canManage = canManageBrokers(user?.role);
  const canDelete = canDeleteBroker(user?.role);
  const canPayout = canRecordBrokerPayout(user?.role);
  const {colors:c,isDark}=useAppTheme();
  const desktop=useDesktopLayout();
  const insets=useSafeAreaInsets();
  const [brokers,setBrokers]=useState<Broker[]>([]);
  const [bookings,setBookings]=useState<Booking[]>([]);
  const [selected,select]=useState('');
  const [search,setSearch]=useState('');
  const [form,setForm]=useState<'profile'|'lead'|'pay'|null>(null);
  const [name,setName]=useState(''), [phone,setPhone]=useState(''), [extra,setExtra]=useState(''), [rate,setRate]=useState('');
  const [link,setLink]=useState(''), [query,setQuery]=useState('');
  const [busy,setBusy]=useState(false), [loading,setLoading]=useState(true);
  const broker=brokers.find(b=>b.id===selected);
  const totals=broker && brokerTotals(broker);
  const heading={color:c.text,fontSize:17,fontWeight:'700'} as const;
  const muted={color:c.subtext,fontSize:13};
  useFocusEffect(useCallback(()=>{
    let active=true;
    Promise.all([api.brokers(siteId),api.getBookings(siteId)]).then(([b,s])=>{
      if(active){setBrokers(b.brokers);setBookings(s.bookings);}
    }).catch(e=>showAlert('Could not load partners',String(e))).finally(()=>{if(active)setLoading(false)});
    return ()=>{active=false};
  },[siteId]));
  const reset=()=>{setForm(null);setLink('');setQuery('')};
  const start=(mode:NonNullable<typeof form>,profile?:Broker)=>{
    reset();setName(profile?.name||'');setPhone(profile?.phone||'');setRate(String(profile?.rate??''));setExtra(profile?.firm||'');setForm(mode);
  };
  const saving = React.useRef(false);
  const save=async(action:BrokerAction)=>{
    if(saving.current)return;
    saving.current=true;
    setBusy(true);
    try{
      const result=await api.manageBroker(siteId,action);
      setBrokers(result.brokers);
      if(action.kind==='profile' && !action.brokerId) select(result.brokers[result.brokers.length-1].id);
      reset();
    }catch(e){showAlert('Could not save',e instanceof Error?e.message:String(e))}
    finally{saving.current=false;setBusy(false)}
  };
  const remove = (title: string, message: string, action: BrokerAction) =>
    showAlert(title, message, [{text:'Cancel',style:'cancel'}, {text:'Delete',style:'destructive',onPress:()=>void save(action)}]);
  const submit=()=>{
    if(form==='profile')return save({kind:'profile',brokerId:broker?.id,name,firm:extra,rate:rate.trim()?Number(rate):NaN,phone});
    if(!broker)return;
    if(form==='lead')return save({kind:'lead',brokerId:broker.id,name,phone,interest:extra});
    return save({kind:'pay',brokerId:broker.id,amount:Number(rate),reference:extra});
  };
  const used=new Set(brokers.flatMap(b=>b.leads.map(l=>l.deal?.bookingId)));
  const eligible=bookings.filter(b=>b.status!=='cancelled' && !used.has(b.id) && (b.buyerName+' '+b.unitRef).toLowerCase().includes(query.trim().toLowerCase()));
  const matches=brokers.filter(b=>(b.name+' '+b.firm+' '+b.phone).toLowerCase().includes(search.trim().toLowerCase()));
  return <><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,gap:12,paddingBottom:48}}>
    {!broker && !form && <>
      <View style={row}><View style={{flex:1}}><TextInput value={search} onChangeText={setSearch} placeholder="Search name, firm or phone"/></View>{canManage && <Button small title="Add broker" icon="add" onPress={()=>start('profile')}/>}</View>
      {!matches.length && <Empty title={loading?'Loading brokers…':search?'No matching brokers':'No brokers yet'} subtitle="Manage your project’s channel partners here." icon="people-outline"/>}
      {matches.map(b=>{const t=brokerTotals(b);return <Card key={b.id} onPress={()=>{select(b.id);reset()}}>
        <View style={row}><Text style={[heading,{flex:1}]}>{b.name}</Text><Badge label={b.active?'Active':'Inactive'} tone={b.active?'success':'neutral'}/></View>
        {!!b.firm && <Text style={muted}>{b.firm}</Text>}
        <Text style={[muted,{marginTop:8}]}>{b.leads.length} leads · {t.deals} deals · {fmtMoney(t.earned)} earned</Text>
      </Card>})}
    </>}
    {broker && totals && <>
      <View style={row}><Button small title="All brokers" variant="outline" icon="arrow-back" onPress={()=>{select('');reset()}}/><Text style={heading}>{broker.name}</Text></View>
      <Card style={{gap:10}}>
        <Text style={muted}>{[broker.firm,broker.phone,broker.rate+'% commission',broker.active?'Active':'Inactive'].filter(Boolean).join(' · ')}</Text>
        <View style={row}>{[['Leads',broker.leads.length],['Deals',totals.deals],['Conversion',totals.conversion+'%']].map(([k,v])=><View key={k} style={{flex:1}}><Text style={heading}>{v}</Text><Text style={muted}>{k}</Text></View>)}</View>
        <Text style={muted}>Earned {fmtMoney(totals.earned)} · Paid {fmtMoney(totals.paid)} · Commission due {fmtMoney(totals.due)}</Text>
        <View style={row}>
          {canManage && <Button small title="Edit profile" variant="outline" onPress={()=>start('profile',broker)}/>}
          {canManage && <Button small title={broker.active?'Deactivate':'Activate'} variant="outline" disabled={busy} onPress={()=>save({kind:'toggle',brokerId:broker.id})}/>}
          {canDelete && <Button small variant="outline" icon="trash-outline" title="Delete broker" disabled={busy} onPress={()=>remove('Delete broker?',`Permanently delete ${broker.name}, their leads, deal links and payout records? Project bookings are kept.`,{kind:'deleteBroker',brokerId:broker.id})}/>}
          {canPayout && <Button small title="Record payout" disabled={totals.due<=0 || busy} onPress={()=>start('pay')}/>}
        </View>
      </Card>
    </>}
    {broker && <>
      <View style={row}><Text style={[heading,{flex:1}]}>Lead pipeline</Text>{canManage && <Button small title="Add lead" icon="add" disabled={!broker.active} onPress={()=>start('lead')}/>}</View>
      {!broker.leads.length && <Text style={muted}>No leads recorded.</Text>}
      {[...broker.leads].reverse().map(l=><Card key={l.id} style={{gap:8}}>
        <View style={row}><Text style={[heading,{flex:1}]}>{l.name}</Text><Badge label={l.stage} tone={l.deal?'success':'neutral'}/></View>
        <Text style={muted}>{[l.date,l.phone,l.interest].filter(Boolean).join(' · ')}</Text>
        {l.deal ? <Text style={muted}>Unit {l.deal.unit} · Booking value {fmtMoney(l.deal.amount)} · Commission ({l.deal.rate}%): {fmtMoney(commissionFor(l.deal.amount,l.deal.rate))}</Text> :
          broker.active && canManage && <View style={row}>
            {(l.stage==='Lost'?['New'] as const:l.stage==='Visited'?['Lost'] as const:['Visited','Lost'] as const).map(stage=>
              <Button key={stage} small variant="outline" disabled={busy} title={stage==='New'?'Reopen':'Mark '+stage.toLowerCase()} onPress={()=>save({kind:'stage',brokerId:broker.id,leadId:l.id,stage})}/>)}
            {l.stage!=='Lost' && <Button small title={link===l.id?'Cancel':'Link booking'} onPress={()=>{setForm(null);setQuery('');setLink(link===l.id?'':l.id)}}/>}
          </View>}
        <View style={row}>
          {canManage && l.deal && <Button small variant="outline" title="Unlink deal" disabled={busy} onPress={()=>remove('Unlink deal?', 'Remove the commission and return this lead to New? The booking is kept.',{kind:'unlinkDeal',brokerId:broker.id,leadId:l.id})}/>}
          {canDelete && <Button small variant="outline" icon="trash-outline" title="Delete lead" disabled={busy} onPress={()=>remove('Delete lead?',`Remove ${l.name} and any linked commission from this broker?`,{kind:'deleteLead',brokerId:broker.id,leadId:l.id})}/>}
        </View>
        {link===l.id && <><TextInput value={query} onChangeText={setQuery} placeholder="Find booking by buyer or unit"/>
          {!eligible.length && <Text style={muted}>No eligible bookings.</Text>}
          {eligible.map(b=><Button key={b.id} small variant="outline" disabled={busy} title={b.buyerName+' · '+b.unitRef+' · Booking value '+fmtMoney(b.amount)} onPress={()=>showAlert('Confirm deal',`Link this booking and earn ${fmtMoney(commissionFor(b.amount,broker.rate))} commission?`,[{text:'Cancel',style:'cancel'},{text:'Confirm',onPress:()=>void save({kind:'convert',brokerId:broker.id,leadId:l.id,bookingId:b.id})}])}/>)}
        </>}
      </Card>)}
      {!!broker.payouts.length && <Card style={{gap:8}}><Text style={heading}>Payout history</Text>{[...broker.payouts].reverse().map(p=><View style={row} key={p.id}><Text style={[muted,{flex:1}]}>{p.date} · {fmtMoney(p.amount)} {p.reference}</Text>{canDelete && <Button small variant="outline" title="Delete payout" disabled={busy} onPress={()=>remove('Delete payout record?',`Remove the ${fmtMoney(p.amount)} record and restore this amount to commission due?`,{kind:'deletePayout',brokerId:broker.id,payoutId:p.id})}/>}</View>)}</Card>}
    </>}
  </ScrollView>
    {form && <Modal visible transparent animationType="slide" onRequestClose={()=>{if(!busy)reset()}}>
      <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined}
        style={{flex:1,backgroundColor:isDark?'rgba(0,0,0,0.65)':'rgba(15,42,89,0.25)'}}>
        <View style={[{flex:1,justifyContent:'flex-end'},desktop && desktopOverlay]}>
          <View style={[{maxHeight:'85%',backgroundColor:c.cardSolid,borderTopLeftRadius:24,borderTopRightRadius:24,
            padding:22,paddingBottom:desktop?22:Math.max(16,insets.bottom)},desktop && desktopDialog]}>
            <View style={[row,{justifyContent:'space-between'}]}>
              <Text style={heading}>{form==='profile'?'Broker profile':form==='lead'?'New lead':'Commission payout'}</Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close form" disabled={busy}
                onPress={reset} style={{padding:8}}><Ionicons name="close" size={22} color={c.subtext}/></TouchableOpacity>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" style={{flexGrow:0,flexShrink:1}} contentContainerStyle={{paddingVertical:12,gap:12}}>
      {form!=='pay' && <>
        <Field label="Name"><TextInput value={name} onChangeText={setName}/></Field>
        <Field label="Mobile number" hint={mobileError(phone)}><TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad"/></Field>
      </>}
      <Field label={form==='profile'?'Firm':form==='lead'?'Unit interest / notes':'Payment reference'}><TextInput value={extra} onChangeText={setExtra}/></Field>
      {form!=='lead' && <Field label={form==='profile'?'Commission rate (%)':'Amount paid (₹)'}><TextInput value={rate} onChangeText={setRate} keyboardType="decimal-pad"/></Field>}
            </ScrollView>
            <View style={[row,{padding:12,borderTopWidth:1,borderColor:c.hairline}]}>
              <Button small title="Save" loading={busy} onPress={submit}/>
              <Button small variant="outline" title="Cancel" disabled={busy} onPress={reset}/>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>}
  </>;
}
