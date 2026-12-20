import {Component,ElementRef,ViewChild} from '@angular/core';
import {bootstrapApplication} from '@angular/platform-browser';
import {FormsModule} from '@angular/forms';
import {DatePipe} from '@angular/common';
import {day,tomorrow,locations,roles,pages,icons,money,nights,seed,Room,Stay} from './model';

@Component({selector:'app-root',imports:[FormsModule,DatePipe],templateUrl:'./preview.html'})
class Preview {
 @ViewChild('modal') modal!:ElementRef<HTMLDialogElement>;
 readonly pages=pages; readonly icons=icons; readonly roles=roles; readonly locations=locations;
 readonly day=day; readonly money=money;
 sites=[seed(0),seed(1)]; site=0; role=roles[0]; page=pages[0]; menu=false;
 tab='Arrivals'; filter='All'; query=''; notice=''; error=''; action='';
 selected?:Stay; room?:Room;
 guest=''; guests=1; from=day; to=tomorrow; time='16:00'; amount:number|null=null;
 reason=''; method='Cash';
 get data(){return this.sites[this.site]}
 get cleaner(){return this.role==='Housekeeping'}
 get owner(){return this.role==='Owner'}
 get active(){return this.data.stays.filter(s=>s.status==='In house')}
 get arrivals(){return this.data.stays.filter(s=>s.status==='Confirmed'&&s.from===day).sort((a,b)=>a.time.localeCompare(b.time))}
 get departures(){return this.active.filter(s=>s.to===day)}
 get tasks(){return this.data.rooms.filter(r=>r.dirty)}
 get due(){return this.active.reduce((a,s)=>a+s.due,0)}
 get drawer(){return this.data.opening+this.data.cash}
 get shortage(){return this.data.recounted?0:this.data.expected-this.data.counted}
 roomFilter='All';
 get filteredRooms(){
  return this.data.rooms.filter(room=>this.roomFilter==='All'||this.status(room)===this.roomFilter);
 }
 shortStatus(state:string){
  if(state==='Needs cleaning')return 'Cleaning';
  if(state==='Maintenance')return 'Service';
  return state;
 }
 get metricNotes(){
  const unpaid=this.active.filter(s=>s.due).length;
  return [
   Math.round(100*this.active.length/this.data.rooms.length)+'% occupancy',
   this.arrivals.length?'Next at '+this.arrivals[0].time:'All arrived',
   this.departures.filter(s=>!s.due).length+' ready to leave',
   unpaid+' unpaid '+(unpaid===1?'stay':'stays')
  ];
 }
 get metrics(){
  return [['Rooms occupied',this.active.length+' / '+this.data.rooms.length,'Rooms'],
  ['Arrivals',this.arrivals.length,'Arrivals'],['Departures',this.departures.length,'Departures'],
  ['Outstanding',money(this.due),'Payments']];
 }
 get list(){
  if(this.page==='Overview')return this.tab==='Arrivals'?this.arrivals:this.tab==='Departures'?this.departures:this.active;
  if(this.page==='Payments')return this.active.filter(s=>s.due);
  return this.data.stays.filter(s=>(this.filter==='All'||this.filter===s.status)&&
   (s.name+' '+s.room.number).toLowerCase().includes(this.query.trim().toLowerCase()));
 }
 go(p:string){
  this.menu=false; this.roomFilter='All'; this.notice=''; this.filter='All';this.query='';
  if(['Arrivals','Departures'].includes(p)){this.tab=p;p='Overview'}
  this.page=this.cleaner?'Housekeeping':p;window.scrollTo(0,0);
 }
 status(r:Room){
  if(r.maintenance)return 'Maintenance';
  if(this.active.some(s=>s.room===r))return 'Occupied';
  if(r.dirty)return 'Needs cleaning';
  return this.arrivals.some(s=>s.room===r)?'Reserved':'Available';
 }
 next(r:Room){return this.arrivals.find(s=>s.room===r)?.time}
 get available(){
  return this.data.rooms.filter(r=>!r.maintenance&&r.capacity>=this.guests&&
   !this.data.stays.some(s=>s.room===r&&['In house','Confirmed'].includes(s.status)&&s.from<this.to&&s.to>this.from));
 }
 get total(){return this.room?this.room.rate*nights(this.from,this.to):0}
 open(action:string,s?:Stay,r?:Room){
  this.action=action;this.selected=s;this.room=r;this.error='';this.reason=this.guest='';this.method='Cash';
  this.from=day;this.to=tomorrow;this.guests=1;this.time='16:00';
  this.amount=s?s.due/100:null;this.modal.nativeElement.showModal();
 }
 record(message:string){
  this.notice=message;this.data.log.unshift(message+' · '+this.role);
 }
 clean(r:Room){
  r.dirty=false;this.record('Room '+r.number+' marked ready');
 }
 submit(){
  const d=this.data,s=this.selected,r=this.room;
  const value=Math.round((this.amount??0)*100);
  const fail=(text:string)=>{this.error=text};
  let message=this.action;
  switch(this.action){
   case 'Reset preview':
    this.sites=[seed(0),seed(1)];this.go('Overview');this.notice='Demo data restored';this.modal.nativeElement.close();return;
   case 'New reservation':
    if(!this.guest.trim()||!Number.isInteger(this.guests)||this.guests<1||this.from<day||!(this.total>0)||!r||!this.available.includes(r))
     return fail('Check the name, stay dates, guest count and available room.');
    d.stays.unshift({name:this.guest.trim(),guests:this.guests,room:r,from:this.from,to:this.to,time:this.time,
     due:this.total,total:this.total,status:'Confirmed'});
    this.go('Reservations'); message='Reservation confirmed · '+this.guest.trim()+' · '+r.number;break;
   case 'Check in':
    if(!s||s.status!=='Confirmed'||s.from!==day||this.status(s.room)!=='Reserved')return fail('The room must be ready and vacant on arrival day.');
    s.status='In house';message='Checked in · '+s.name;break;
   case 'Cancel reservation':
    if(!s||s.status!=='Confirmed'||!this.reason.trim())return fail('Enter a cancellation reason.');
    s.status='Cancelled';message='Cancelled · '+s.name+' · '+this.reason;break;
   case 'Record payment':
    if(!s||s.status!=='In house'||value<=0||value>s.due||this.method==='UPI'&&!this.reason.trim())return fail('Check the payment amount and reference.');
    s.due-=value;if(this.method==='Cash')d.cash+=value;
    message=s.name+' · '+this.method+' · '+money(value)+(this.method==='UPI'?' · '+this.reason:'');
    d.receipts.unshift(message);break;
   case 'Check out':
    if(!s||s.status!=='In house'||s.due)return fail('Settle the balance first.');
    s.status='Checked out';s.room.dirty=true;message='Checked out · '+s.name+' · Cleaning requested for '+s.room.number;break;
   case 'Owner recount':
    if(!this.owner||value!==d.expected||!this.reason.trim())return fail('Enter the matching amount and a reason.');
    d.recounted=true;message='Recount matched · '+money(value)+' · '+this.reason+' · Review carry-forward';break;
   case 'Close shift':
    if(this.amount===null||!Number.isSafeInteger(value)||value<0)return fail('Enter the cash counted.');
    d.snapshot=[...this.active.filter(x=>x.due).map(stay=>({stay,label:stay.name+' · guest balance',before:money(stay.due),ack:''})),
     ...this.tasks.map(room=>({room,label:'Room '+room.number+' · cleaning',before:'Dirty',ack:''}))];
    d.expected=this.drawer;d.counted=d.opening=value;d.cash=0;d.shift++;d.recounted=false;
    message='Shift closed · Counted '+money(value)+' · Expected '+money(d.expected);break;
  }
  this.record(message);this.modal.nativeElement.close();
 }
}
bootstrapApplication(Preview).catch(console.error);
