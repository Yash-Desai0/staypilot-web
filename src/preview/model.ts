export const day = '2026-12-22';
export const tomorrow = '2026-12-23';
export const locations = ['Cedar House', 'Lakeview Inn'];
export const roles = ['Owner', 'Receptionist', 'Housekeeping'];
export const pages = ['Overview','Reservations','Rooms','Payments','Shift handover','Housekeeping','Activity'];
export const icons: Record<string,string> = {
 Overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 Reservations:'M3 5h18v16H3z M7 3v5m10-5v5M3 11h18M8 15h2m4 0h2',
 Rooms:'M3 20V5m0 12h18v3m0-3v-5q0-2-2-2h-7v7M6 10h4v4H6z',
 Payments:'M3 6h18v13H3zM3 10h18M7 15h3',
 'Shift handover':'M3 7h17l-4-4m5 14H4l4 4',
 Housekeeping:'M10 3Q9 11 2 12q7 1 8 9 1-8 8-9-7-1-8-9M19 2v6m-3-3h6',
 Activity:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l4 2',
 Arrivals:'M3 12h12l-4-4m4 4-4 4M15 4h5v16h-5',
 Departures:'M4 12h17l-4-4m4 4-4 4M11 4H3v16h8',
 Hotel:'M4 21V3h12v18M16 10h5v11M8 7h4m-4 4h4m-4 4h4M2 21h20',
 Reset:'M3 11a9 9 0 1 1 2 7M3 5v6h6',
 Search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6'
};
export function money(paise:number) {
 return '₹'+(paise/100).toLocaleString('en-IN',{minimumFractionDigits:paise%100?2:0});
}
export function nights(from:string,to:string) { return (Date.parse(to)-Date.parse(from))/86400000; }
export function roomList(site:number) {
 return Array.from({length:site?8:12},(_,i)=>({
  number:101+site*300+Math.floor(i/4)*100+i%4,
  type:['Deluxe','Garden suite','Classic','Classic'][i%4],
  capacity:i%4===1?4:2, rate:[320000,460000,250000,250000][i%4],
  dirty:i===2||i===6, maintenance:i===7
 }));
}
export type Room = ReturnType<typeof roomList>[number];
export type Stay = {room:Room,name:string,from:string,to:string,time:string,guests:number,status:string,due:number,total:number};
export function seed(site:number) {
 const rooms=roomList(site);
 const names=site?['Dev Rao','Riya Das','Neha Shah','Rahul Sen','Kiran Das','Reva Jain']:
 ['Mohan Shah','Ananya Rao','Ketan Mehta','Aarav Joshi','Diya Kapoor','Vikram Iyer','', '', 'Isha Patel','Kabir Bose','Mira Sen'];
 const stays:Stay[]=[];
 names.forEach((name,i)=>{
  if(!name)return;
  const arriving=[1,2,5].includes(i);
  const from=arriving?day:'2026-12-21',to=[0,4].includes(i)?day:tomorrow;
  const total=rooms[i].rate*nights(from,to);
  stays.push({name,room:rooms[i],from,to,guests:2,time:i===2?'14:30':i===1?'15:00':'17:00',
   total,due:arriving?total:i===0?120000:i===3?250000:0,status:arriving?'Confirmed':'In house'});
 });
 const task=(room:Room)=>({label:'Room '+room.number+' · cleaning',before:'Dirty',room,ack:''});
 const snapshot=[
  {label:names[4]+' · guest balance',before:money(rooms[4].rate),stay:stays[4],ack:''},
  ...rooms.filter(r=>r.dirty).map(task)
 ] as {label:string,before:string,stay?:Stay,room?:Room,ack:string}[];
 return {rooms,stays,snapshot,expected:800000,counted:780000,opening:780000,cash:rooms[4].rate,
  recounted:false,shift:2,log:['Cash received · '+names[4]+' · '+money(rooms[4].rate),'Morning shift closed · ₹200 short'],
  receipts:[names[4]+' · Cash · '+money(rooms[4].rate)]};
}
